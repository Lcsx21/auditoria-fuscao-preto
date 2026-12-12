-- =====================================================================
-- AUDITORIA FUSCÃO PRETO — schema inicial
-- Tabelas: profiles (usuários), lojas, auditorias, minuciosos, produtos, historico
-- Segurança: RLS em todas as tabelas; acesso apenas para usuários aprovados
-- =====================================================================

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- USUÁRIOS (perfil ligado ao auth.users)
-- papel: admin  -> gerencia usuários, pode reabrir/excluir auditorias
--        auditor -> uso normal do sistema
--        pendente -> cadastrado, aguardando aprovação (sem acesso aos dados)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text not null default '',
  papel text not null default 'pendente' check (papel in ('admin','auditor','pendente')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and papel in ('admin','auditor')
  );
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;

grant execute on function private.is_member() to authenticated;
grant execute on function private.is_admin() to authenticated;

-- O primeiro usuário cadastrado vira administrador; os demais ficam pendentes.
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
  insert into public.profiles (id, nome, email, papel)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nome'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    v_papel
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Só admin altera papel; nunca deixa o sistema sem administrador.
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
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function private.profiles_guard();

-- ---------------------------------------------------------------------
-- utilitário: updated_at
-- ---------------------------------------------------------------------
create or replace function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- LOJAS
-- ---------------------------------------------------------------------
create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null,
  nome text not null,
  endereco text not null default '',
  responsavel text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  constraint lojas_codigo_unique unique (codigo),
  constraint lojas_codigo_nao_vazio check (length(trim(codigo)) > 0),
  constraint lojas_nome_nao_vazio check (length(trim(nome)) > 0)
);

create trigger lojas_updated_at before update on public.lojas
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- AUDITORIAS
-- ---------------------------------------------------------------------
create table public.auditorias (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  loja_id uuid not null references public.lojas(id) on delete restrict,
  auditor_id uuid references public.profiles(id) on delete set null default auth.uid(),
  auditor_nome text not null,
  data_inicio timestamptz not null default now(),
  data_fim timestamptz,
  status text not null default 'em_andamento' check (status in ('em_andamento','finalizada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  constraint auditorias_auditor_nao_vazio check (length(trim(auditor_nome)) > 0)
);

create index auditorias_loja_idx on public.auditorias(loja_id);
create index auditorias_status_idx on public.auditorias(status);
create index auditorias_data_idx on public.auditorias(data_inicio desc);

create or replace function private.auditorias_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'em_andamento';
    new.data_fim := null;
    return new;
  end if;

  -- auditoria finalizada: somente admin pode reabrir; nada mais é alterado
  if old.status = 'finalizada' then
    if new.status = 'em_andamento' then
      if not private.is_admin() then
        raise exception 'Apenas administradores podem reabrir uma auditoria finalizada.';
      end if;
      new.data_fim := null;
    else
      raise exception 'Auditoria finalizada não pode ser alterada. Reabra-a primeiro.';
    end if;
  elsif new.status = 'finalizada' then
    new.data_fim := now();
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger auditorias_guard before insert or update on public.auditorias
  for each row execute function private.auditorias_guard();

-- ---------------------------------------------------------------------
-- MINUCIOSOS (itens faltantes de uma auditoria)
-- total = custo_unitario × quantidade_faltante (calculado pelo banco)
-- ---------------------------------------------------------------------
create table public.minuciosos (
  id uuid primary key default gen_random_uuid(),
  auditoria_id uuid not null references public.auditorias(id) on delete cascade,
  setor text not null,
  chefe_setor text not null default '',
  codigo_produto text not null,
  descricao text not null default '',
  fabricante text not null default '',
  custo_unitario numeric(14,2) not null check (custo_unitario >= 0),
  quantidade_faltante numeric(14,3) not null check (quantidade_faltante > 0),
  total numeric(16,2) generated always as (round(custo_unitario * quantidade_faltante, 2)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  constraint minuciosos_setor_nao_vazio check (length(trim(setor)) > 0),
  constraint minuciosos_codigo_nao_vazio check (length(trim(codigo_produto)) > 0)
);

create index minuciosos_auditoria_idx on public.minuciosos(auditoria_id);
create index minuciosos_codigo_idx on public.minuciosos(codigo_produto);

-- Não permite alterar minuciosos de auditoria finalizada
create or replace function private.minuciosos_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
  v_aud uuid;
begin
  v_aud := case when tg_op = 'DELETE' then old.auditoria_id else new.auditoria_id end;
  select status into v_status from public.auditorias where id = v_aud;
  if v_status = 'finalizada' then
    raise exception 'Esta auditoria está finalizada. Os minuciosos não podem ser alterados.';
  end if;
  if tg_op = 'UPDATE' then
    if new.auditoria_id <> old.auditoria_id then
      select status into v_status from public.auditorias where id = old.auditoria_id;
      if v_status = 'finalizada' then
        raise exception 'Esta auditoria está finalizada. Os minuciosos não podem ser alterados.';
      end if;
    end if;
    new.updated_at := now();
    new.updated_by := auth.uid();
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger minuciosos_guard before insert or update or delete on public.minuciosos
  for each row execute function private.minuciosos_guard();

-- ---------------------------------------------------------------------
-- PRODUTOS (catálogo alimentado automaticamente pelos minuciosos,
-- usado para autopreencher descrição/fabricante/custo pelo código)
-- ---------------------------------------------------------------------
create table public.produtos (
  codigo text primary key,
  descricao text not null default '',
  fabricante text not null default '',
  custo_unitario numeric(14,2) not null default 0,
  updated_at timestamptz not null default now()
);

create or replace function private.minuciosos_sync_produto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.produtos (codigo, descricao, fabricante, custo_unitario, updated_at)
  values (trim(new.codigo_produto), new.descricao, new.fabricante, new.custo_unitario, now())
  on conflict (codigo) do update
    set descricao = excluded.descricao,
        fabricante = excluded.fabricante,
        custo_unitario = excluded.custo_unitario,
        updated_at = now();
  return new;
end;
$$;

create trigger minuciosos_sync_produto after insert or update on public.minuciosos
  for each row execute function private.minuciosos_sync_produto();

-- ---------------------------------------------------------------------
-- HISTÓRICO DE ALTERAÇÕES (gravado somente por trigger)
-- ---------------------------------------------------------------------
create table public.historico (
  id bigint generated always as identity primary key,
  tabela text not null,
  registro_id text not null,
  acao text not null check (acao in ('INSERT','UPDATE','DELETE')),
  descricao text not null default '',
  auditoria_id uuid,
  dados_antigos jsonb,
  dados_novos jsonb,
  usuario_id uuid default auth.uid(),
  usuario_nome text,
  created_at timestamptz not null default now()
);

create index historico_created_idx on public.historico(created_at desc);
create index historico_auditoria_idx on public.historico(auditoria_id);

create or replace function private.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb;
  v_desc text;
  v_aud uuid;
  v_nome text;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;

  if tg_table_name = 'lojas' then
    v_desc := 'Loja ' || (v_row->>'codigo') || ' — ' || (v_row->>'nome');
  elsif tg_table_name = 'auditorias' then
    v_aud := (v_row->>'id')::uuid;
    v_desc := 'Auditoria nº ' || (v_row->>'numero');
    if tg_op = 'UPDATE' and old.status is distinct from new.status then
      v_desc := v_desc || case when new.status = 'finalizada' then ' finalizada' else ' reaberta' end;
    end if;
  elsif tg_table_name = 'minuciosos' then
    v_aud := (v_row->>'auditoria_id')::uuid;
    v_desc := 'Minucioso ' || (v_row->>'codigo_produto') || ' — ' || coalesce(v_row->>'descricao', '')
              || ' (setor ' || (v_row->>'setor') || ')';
  else
    v_desc := tg_table_name;
  end if;

  select nome into v_nome from public.profiles where id = auth.uid();

  insert into public.historico (tabela, registro_id, acao, descricao, auditoria_id,
                                dados_antigos, dados_novos, usuario_id, usuario_nome)
  values (
    tg_table_name,
    v_row->>'id',
    tg_op,
    v_desc,
    v_aud,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end,
    auth.uid(),
    v_nome
  );

  return null;
end;
$$;

create trigger lojas_historico after insert or update or delete on public.lojas
  for each row execute function private.registrar_historico();
create trigger auditorias_historico after insert or update or delete on public.auditorias
  for each row execute function private.registrar_historico();
create trigger minuciosos_historico after insert or update or delete on public.minuciosos
  for each row execute function private.registrar_historico();

-- ---------------------------------------------------------------------
-- INDICADORES DO DASHBOARD (respeita RLS: security invoker)
-- ---------------------------------------------------------------------
create or replace function public.dashboard_stats() returns json
language sql stable security invoker set search_path = '' as $$
  select json_build_object(
    'total_lojas',            (select count(*) from public.lojas),
    'auditorias_total',       (select count(*) from public.auditorias),
    'auditorias_finalizadas', (select count(*) from public.auditorias where status = 'finalizada'),
    'auditorias_andamento',   (select count(*) from public.auditorias where status = 'em_andamento'),
    'minuciosos_total',       (select count(*) from public.minuciosos),
    'valor_total_faltas',     (select coalesce(sum(total), 0) from public.minuciosos)
  );
$$;

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.lojas      enable row level security;
alter table public.auditorias enable row level security;
alter table public.minuciosos enable row level security;
alter table public.produtos   enable row level security;
alter table public.historico  enable row level security;

-- profiles
create policy "profiles: ver o próprio ou membros veem todos" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_member()));
create policy "profiles: usuário edita o próprio nome / admin edita todos" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

-- lojas
create policy "lojas: membros leem" on public.lojas
  for select to authenticated using ((select private.is_member()));
create policy "lojas: membros cadastram" on public.lojas
  for insert to authenticated with check ((select private.is_member()));
create policy "lojas: membros editam" on public.lojas
  for update to authenticated using ((select private.is_member())) with check ((select private.is_member()));
create policy "lojas: membros excluem" on public.lojas
  for delete to authenticated using ((select private.is_member()));

-- auditorias
create policy "auditorias: membros leem" on public.auditorias
  for select to authenticated using ((select private.is_member()));
create policy "auditorias: membros abrem" on public.auditorias
  for insert to authenticated with check ((select private.is_member()));
create policy "auditorias: membros atualizam" on public.auditorias
  for update to authenticated using ((select private.is_member())) with check ((select private.is_member()));
create policy "auditorias: admin exclui" on public.auditorias
  for delete to authenticated using ((select private.is_admin()));

-- minuciosos
create policy "minuciosos: membros leem" on public.minuciosos
  for select to authenticated using ((select private.is_member()));
create policy "minuciosos: membros cadastram" on public.minuciosos
  for insert to authenticated with check ((select private.is_member()));
create policy "minuciosos: membros editam" on public.minuciosos
  for update to authenticated using ((select private.is_member())) with check ((select private.is_member()));
create policy "minuciosos: membros excluem" on public.minuciosos
  for delete to authenticated using ((select private.is_member()));

-- produtos (escrita feita pelo trigger; leitura para membros)
create policy "produtos: membros leem" on public.produtos
  for select to authenticated using ((select private.is_member()));

-- historico (somente leitura; gravação apenas via trigger)
create policy "historico: membros leem" on public.historico
  for select to authenticated using ((select private.is_member()));

-- ---------------------------------------------------------------------
-- PERMISSÕES DA API (anon não acessa nada)
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.lojas, public.auditorias, public.minuciosos,
              public.produtos, public.historico from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.lojas, public.auditorias, public.minuciosos to authenticated;
grant select on public.produtos, public.historico to authenticated;
revoke execute on function public.dashboard_stats() from anon, public;
grant execute on function public.dashboard_stats() to authenticated;
