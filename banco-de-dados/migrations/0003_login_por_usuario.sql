-- Login por nome de usuário + senha (sem e-mail visível).
-- O Supabase Auth exige um e-mail: o sistema usa internamente "<usuario>@auditoria.invalid"
-- (domínio reservado, nunca recebe mensagens).

-- 1. Coluna de usuário no perfil
alter table public.profiles add column usuario text;

-- 2. Contas existentes passam a usar o e-mail interno
update public.profiles p
   set usuario = lower(split_part(p.email, '@', 1));

update auth.users u
   set email = p.usuario || '@auditoria.invalid', updated_at = now()
  from public.profiles p
 where p.id = u.id and u.email not like '%@auditoria.invalid';

update auth.identities i
   set identity_data = i.identity_data || jsonb_build_object('email', u.email), updated_at = now()
  from auth.users u
 where i.user_id = u.id and i.provider = 'email';

update public.profiles p set email = u.email from auth.users u where u.id = p.id;

alter table public.profiles alter column usuario set not null;
alter table public.profiles add constraint profiles_usuario_unique unique (usuario);
alter table public.profiles add constraint profiles_usuario_formato check (usuario ~ '^[a-z0-9._-]{3,30}$');

-- 3. Novo cadastro grava o usuário
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_papel text;
begin
  perform pg_advisory_xact_lock(424242);
  if exists (select 1 from public.profiles where papel = 'admin') then
    v_papel := 'pendente';
  else
    v_papel := 'admin';
  end if;
  insert into public.profiles (id, nome, email, usuario, papel)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nome'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    lower(coalesce(nullif(trim(new.raw_user_meta_data->>'usuario'), ''), split_part(new.email, '@', 1))),
    v_papel
  );
  return new;
end;
$$;

-- 4. Usuário não pode ser alterado depois de criado
create or replace function private.profiles_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.papel is distinct from old.papel then
    if not private.is_admin() then
      raise exception 'Apenas administradores podem alterar o papel de um usuário.';
    end if;
    if old.papel = 'admin' and new.papel <> 'admin'
       and (select count(*) from public.profiles where papel = 'admin') <= 1 then
      raise exception 'O sistema precisa de pelo menos um administrador.';
    end if;
  end if;
  new.id := old.id;
  new.email := old.email;
  new.usuario := old.usuario;
  new.updated_at := now();
  return new;
end;
$$;

-- 5. Administrador redefine a senha de um usuário (substitui "esqueci minha senha")
create or replace function public.admin_redefinir_senha(p_usuario_id uuid, p_nova_senha text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Apenas administradores podem redefinir senhas.';
  end if;
  if p_nova_senha is null or length(p_nova_senha) < 6 then
    raise exception 'A senha deve ter pelo menos 6 caracteres.';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_nova_senha, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_usuario_id;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;
end;
$$;

revoke all on function public.admin_redefinir_senha(uuid, text) from public, anon;
grant execute on function public.admin_redefinir_senha(uuid, text) to authenticated;
