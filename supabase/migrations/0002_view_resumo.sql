-- Resumo de auditorias (respeita RLS das tabelas base via security_invoker)
create view public.auditorias_resumo with (security_invoker = true) as
select
  a.id, a.numero, a.loja_id, a.auditor_id, a.auditor_nome, a.data_inicio, a.data_fim,
  a.status, a.created_at, a.updated_at,
  l.codigo as loja_codigo,
  l.nome   as loja_nome,
  count(m.id)::int                    as qtd_itens,
  coalesce(sum(m.total), 0)::numeric  as valor_total
from public.auditorias a
join public.lojas l on l.id = a.loja_id
left join public.minuciosos m on m.auditoria_id = a.id
group by a.id, l.id;

revoke all on public.auditorias_resumo from anon;
grant select on public.auditorias_resumo to authenticated;
