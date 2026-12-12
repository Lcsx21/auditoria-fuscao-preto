# Banco de dados — Supabase (PostgreSQL)

Projeto Supabase: **auditoria-fuscao-preto** (região São Paulo, `sa-east-1`)
URL da API: `https://tbaclhhzgcjtcubyript.supabase.co`
Painel: https://supabase.com/dashboard/project/tbaclhhzgcjtcubyript

## Migrações (aplicadas, em ordem)

| Arquivo | O que faz |
|---|---|
| [`0001_schema_inicial.sql`](migrations/0001_schema_inicial.sql) | Tabelas, regras de negócio (triggers), histórico automático, indicadores do dashboard e segurança (RLS) |
| [`0002_view_resumo.sql`](migrations/0002_view_resumo.sql) | View `auditorias_resumo` (itens e valor total por auditoria) |
| [`0003_login_por_usuario.sql`](migrations/0003_login_por_usuario.sql) | Login por nome de usuário (sem e-mail) e redefinição de senha pelo administrador |
| [`0004_remover_usuario.sql`](migrations/0004_remover_usuario.sql) | Administrador remove usuários (não pode remover a si mesmo; os dados registrados pela pessoa são mantidos) |

Para recriar o banco em outro projeto Supabase, execute os arquivos **em ordem** no *SQL Editor* do painel.

## Tabelas

| Tabela | Conteúdo |
|---|---|
| `profiles` | Usuários do sistema: nome, usuário, permissão (`admin`, `auditor`, `pendente`) |
| `lojas` | Código, nome, endereço, responsável |
| `auditorias` | Loja, auditor, início, fim, status (`em_andamento` / `finalizada`), número sequencial |
| `minuciosos` | Itens faltantes: setor, chefe, código, descrição, fabricante, custo, quantidade e **total calculado** (`custo × quantidade`) |
| `produtos` | Catálogo preenchido automaticamente a partir dos minuciosos (autopreenchimento pelo código) |
| `historico` | Registro automático de toda criação, alteração e exclusão |

## Regras garantidas pelo banco
- Usuário `pendente` não acessa nenhum dado; o primeiro cadastrado vira `admin`.
- Auditoria finalizada bloqueia alterações nos minuciosos; só `admin` reabre ou exclui auditorias.
- Loja com auditorias não pode ser excluída.
- O sistema nunca fica sem administrador.

## Login sem e-mail
O Supabase Auth exige um e-mail por conta. O sistema usa internamente `<usuario>@auditoria.invalid`
(domínio reservado, que nunca recebe mensagens). Para funcionar, a opção **Authentication → Sign In / Providers → Email → Confirm email**
precisa estar **desligada** no painel.
