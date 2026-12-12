-- Administrador remove um usuário do sistema (conta de acesso + perfil).
-- Lojas, auditorias, minuciosos e histórico criados por ele são mantidos
-- (as referências ao usuário ficam vazias: on delete set null).

create or replace function public.admin_remover_usuario(p_usuario_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_papel text;
begin
  if not private.is_admin() then
    raise exception 'Apenas administradores podem remover usuários.';
  end if;
  if p_usuario_id = auth.uid() then
    raise exception 'Você não pode remover o seu próprio usuário.';
  end if;

  select papel into v_papel from public.profiles where id = p_usuario_id;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;
  if v_papel = 'admin' and (select count(*) from public.profiles where papel = 'admin') <= 1 then
    raise exception 'O sistema precisa de pelo menos um administrador.';
  end if;

  -- Remove a conta de acesso; o perfil é removido em cascata
  delete from auth.users where id = p_usuario_id;
end;
$$;

revoke all on function public.admin_remover_usuario(uuid) from public, anon;
grant execute on function public.admin_remover_usuario(uuid) to authenticated;
