# Auditoria Fuscão Preto

Sistema web para auditoria de lojas e registro de minuciosos (produtos faltantes), com geração de Excel e PDF.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL + Auth)

---

## 1. Como o sistema funciona

| Módulo | O que faz |
|---|---|
| **Dashboard** | Total de lojas, auditorias realizadas e em andamento, minuciosos registrados, valor total das faltas, últimas atividades |
| **Lojas** | Cadastrar, editar e excluir (código, nome, endereço, responsável). A página da loja mostra o histórico de auditorias |
| **Auditorias** | Abrir (loja, auditor, data e hora), acompanhar, finalizar e consultar. Filtros por loja, status e período |
| **Minuciosos** | Cadastro rápido dentro da auditoria: setor, chefe do setor, código, descrição, fabricante, custo unitário e quantidade faltante. O **total = custo × quantidade** é calculado pelo banco. É possível editar, excluir, duplicar e pesquisar |
| **Relatórios** | Excel (.xlsx) com fórmulas, subtotais por setor e total geral; PDF individual por minucioso, no modelo "Relatório minucioso de falta de produtos"; PDF consolidado da auditoria |
| **Histórico** | Toda criação, alteração e exclusão é gravada automaticamente, com usuário, data e campos alterados |
| **Usuários** | (somente admin) aprovar cadastros e definir permissões |

### Regras de negócio aplicadas pelo banco de dados
- O total do minucioso é uma coluna calculada: `round(custo_unitario × quantidade_faltante, 2)`.
- Em auditoria **finalizada**, os minuciosos não podem ser criados, alterados nem excluídos. Só um **administrador** pode reabri-la.
- Loja com auditorias não pode ser excluída (preserva o histórico).
- Somente administradores podem excluir auditorias.
- Usuário **pendente** não acessa nenhum dado (Row Level Security).
- O **primeiro usuário cadastrado vira administrador** automaticamente. Os seguintes entram como pendentes até serem aprovados.

### Agilidade no cadastro
- **Enter** salva o item. Setor e chefe continuam preenchidos para o próximo produto.
- Ao digitar um **código** já registrado antes, descrição, fabricante e custo são preenchidos sozinhos.
- Ao escolher um **setor** já usado na loja, o chefe do setor é sugerido.
- O formulário em preenchimento é **salvo automaticamente** como rascunho no aparelho: se a página recarregar, nada se perde.
- Valores aceitam o padrão brasileiro (`1.234,50`).

---

## 2. Banco de dados (Supabase)

Projeto já criado e configurado: **auditoria-fuscao-preto** (região São Paulo, `sa-east-1`).

Tabelas: `profiles` (usuários), `lojas`, `auditorias`, `minuciosos`, `produtos` (catálogo alimentado automaticamente), `historico`. Também há a view `auditorias_resumo` e a função `dashboard_stats()`.

Os scripts estão em [`supabase/migrations/`](supabase/migrations/). Para recriar tudo em outro projeto Supabase, execute os arquivos em ordem no **SQL Editor**.

### Configuração de autenticação (fazer uma vez no painel do Supabase)
Painel → **Authentication → URL Configuration**:
- **Site URL**: `https://lcsx21.github.io/auditoria-fuscao-preto/`
- **Redirect URLs**: adicionar `https://lcsx21.github.io/auditoria-fuscao-preto/**` e `http://localhost:3000/**`

Confirmação de e-mail: por padrão, o Supabase exige que o usuário confirme o e-mail. O servidor de e-mail embutido tem limite baixo de envios por hora. Há duas opções:
- desligar em **Authentication → Sign In / Providers → Email → Confirm email** (o acesso continua protegido, porque novos usuários entram como pendentes até o admin aprovar), **ou**
- configurar um SMTP próprio em **Authentication → Emails → SMTP Settings**.

---

## 3. Rodar no computador

Requisitos: Node.js 20.9 ou superior.

```bash
npm install
cp .env.example .env.local   # e preencha as variáveis (veja abaixo)
npm run dev                  # http://localhost:3000
```

### Variáveis de ambiente

| Variável | Onde encontrar |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → *publishable key* (`sb_publishable_...`) |

A chave *publishable* pode ficar no navegador: a segurança dos dados é garantida pelas políticas RLS do banco. **Nunca** coloque a chave `service_role`/`secret` no projeto.

---

## 4. Publicação (GitHub Pages)

O sistema é gerado como site estático (`output: "export"`) e publicado no **GitHub Pages**:

**https://lcsx21.github.io/auditoria-fuscao-preto/**

- Todo `git push` na branch `main` dispara o workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), que gera o site e publica. O andamento aparece na aba **Actions** do repositório.
- As variáveis do Supabase ficam em **Settings → Secrets and variables → Actions → Variables** (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- Toda a segurança dos dados fica no banco (RLS). O site só contém HTML/JS e a chave pública.
- As telas de detalhe usam parâmetro na URL (`/auditorias/ver/?id=...`, `/lojas/ver/?id=...`), porque um site estático não gera uma página por registro.
- `scripts/corrigir-export.mjs` roda depois do build e ajusta os nomes dos arquivos de navegação do Next 16 para o formato que o navegador pede.

O mesmo conteúdo da pasta `out/` funciona em qualquer hospedagem estática (Vercel, Netlify, Cloudflare Pages). Fora do GitHub Pages, gere sem `NEXT_PUBLIC_BASE_PATH`.

Para testar o build localmente: `npm run build` e sirva a pasta `out/` (por exemplo, `npx serve out`).

---

## 5. Manutenção

- **Novos auditores:** a pessoa se cadastra pela tela de login, e o admin libera em **Usuários** (troca "Pendente" por "Auditor").
- **Backup:** o Supabase faz backup diário no plano Pro. No plano gratuito, exporte periodicamente pelo painel (Database → Backups) ou com `pg_dump`.
- **Plano gratuito do Supabase:** projetos sem acesso por 7 dias são pausados. Basta reativar no painel (os dados são mantidos). Para uso diário em produção, recomenda-se o plano Pro.
- **Quadros em branco do PDF individual:** os títulos ("MOTIVO CHEFE SETOR", "MOTIVO INVENTÁRIO", "MOTIVO ALLAN") ficam em [`lib/config.ts`](lib/config.ts). São espaços para preenchimento à mão depois da impressão: o sistema não grava motivos nem justificativas. Para remover os quadros, deixe a lista vazia.
- **Linhas de assinatura do PDF consolidado:** também em [`lib/config.ts`](lib/config.ts).
- **Atualizar dependências:** `npm outdated` e depois `npm update`. Rode `npm run build` antes de publicar.

### Estrutura
```
app/(app)/           páginas autenticadas (dashboard, lojas, auditorias, histórico, usuários)
app/login, app/auth  login, cadastro, recuperação de senha
components/          interface (menu, formulários, modais, avisos)
lib/export/          geração de Excel e PDF
lib/supabase/        cliente Supabase do navegador
app/(app)/layout.tsx verifica a sessão e a permissão antes de abrir o sistema
.github/workflows/   publicação automática no GitHub Pages
supabase/migrations  estrutura do banco (tabelas, RLS, triggers)
```
