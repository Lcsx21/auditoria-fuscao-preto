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
- **Site URL**: o endereço publicado, por exemplo `https://auditoria-fuscao-preto.vercel.app`
- **Redirect URLs**: adicionar `https://SEU-DOMINIO/auth/callback` e `http://localhost:3000/auth/callback`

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

## 4. Publicar na Vercel

1. Crie um repositório no GitHub e envie esta pasta (o `.gitignore` já exclui `.env.local` e `node_modules`).
2. Em [vercel.com](https://vercel.com) → **Add New → Project** → importe o repositório. O framework (Next.js) é detectado sozinho.
3. Em **Environment Variables**, cadastre `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Clique em **Deploy**. Ao final, você recebe a URL pública.
5. Volte ao Supabase e coloque essa URL em **Site URL** e **Redirect URLs** (seção 2).
6. Acesse a URL, clique em **Criar cadastro** e cadastre-se. Por ser o primeiro usuário, você vira **administrador**.

Alternativa sem GitHub: `npx vercel` dentro da pasta (pede login na Vercel), depois `npx vercel --prod`.

Funciona em qualquer hospedagem que rode Next.js (Netlify, Render, VPS com `npm run build && npm start`).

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
lib/supabase/        clientes Supabase (navegador, servidor, proxy de sessão)
proxy.ts             protege as rotas e renova a sessão
supabase/migrations  estrutura do banco (tabelas, RLS, triggers)
```
