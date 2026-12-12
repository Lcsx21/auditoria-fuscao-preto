# Auditoria Fuscão Preto

Sistema web para auditoria de lojas e registro de minuciosos (produtos faltantes), com geração de Excel e PDF.

**No ar:** https://lcsx21.github.io/auditoria-fuscao-preto/

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL + Auth) · GitHub Pages

---

## Estrutura do projeto

```
auditoria-fuscao-preto/
├── frontend/                    ← site (Next.js)
│   ├── app/                     páginas
│   │   ├── (app)/               telas do sistema: dashboard, lojas, auditorias, histórico, usuários
│   │   ├── login/               login e cadastro (usuário + senha)
│   │   └── auth/nova-senha/     troca da própria senha
│   ├── components/              menu, formulários, modais, avisos
│   ├── lib/
│   │   ├── export/              geração de Excel e PDF
│   │   ├── supabase/            conexão com o banco
│   │   ├── config.ts            textos dos PDFs (quadros e assinaturas)
│   │   └── usuario.ts           regras do nome de usuário
│   ├── scripts/                 ajuste pós-build do site estático
│   ├── .env.local               chaves do Supabase (não vai para o GitHub)
│   └── package.json
├── banco-de-dados/              ← Supabase (PostgreSQL)
│   ├── migrations/              estrutura do banco, em ordem (tabelas, segurança, regras)
│   └── README.md                tabelas e regras explicadas
├── .github/workflows/           publicação automática no GitHub Pages
└── auditoria-fuscao-preto.code-workspace   ← abra este arquivo no VS Code
```

**No VS Code:** *Arquivo → Abrir Workspace a partir do Arquivo…* → `auditoria-fuscao-preto.code-workspace`. As pastas aparecem separadas: Projeto, Front-end e Banco de dados.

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
| **Usuários** | (somente admin) aprovar cadastros, definir permissões, redefinir senhas e remover usuários |

### Acesso: usuário e senha (sem e-mail)
- Cadastro pela tela de login: **nome, usuário e senha**. O primeiro cadastrado vira **administrador**; os demais ficam **pendentes** até o admin aprovar em **Usuários**.
- Esqueceu a senha? O administrador usa **Redefinir senha** em Usuários.
- Cada pessoa troca a própria senha pelo botão **Senha**, no rodapé do menu.

### Regras de negócio aplicadas pelo banco de dados
- O total do minucioso é uma coluna calculada: `round(custo_unitario × quantidade_faltante, 2)`.
- Em auditoria **finalizada**, os minuciosos não podem ser criados, alterados nem excluídos. Só um **administrador** pode reabri-la.
- Loja com auditorias não pode ser excluída (preserva o histórico).
- Somente administradores podem excluir auditorias.
- Usuário **pendente** não acessa nenhum dado (Row Level Security).

### Agilidade no cadastro
- **Enter** salva o item. Setor e chefe continuam preenchidos para o próximo produto.
- Ao digitar um **código** já registrado antes, descrição, fabricante e custo são preenchidos sozinhos.
- Ao escolher um **setor** já usado na loja, o chefe do setor é sugerido.
- O formulário em preenchimento é **salvo automaticamente** como rascunho no aparelho: se a página recarregar, nada se perde.
- Valores aceitam o padrão brasileiro (`1.234,50`).

---

## 2. Banco de dados

Detalhes em [`banco-de-dados/README.md`](banco-de-dados/README.md).

Projeto Supabase **auditoria-fuscao-preto** (conta dev.carvalholucas@gmail.com, região São Paulo). Para o cadastro funcionar sem e-mail, a opção **Authentication → Sign In / Providers → Email → Confirm email** precisa estar **desligada** no painel.

---

## 3. Rodar no computador

Requisitos: Node.js 20.9 ou superior.

```bash
cd frontend
npm install
cp .env.example .env.local   # e preencha as variáveis (veja abaixo)
npm run dev                  # http://localhost:3000
```

| Variável | Onde encontrar |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → *publishable key* (`sb_publishable_...`) |

A chave *publishable* pode ficar no navegador: a segurança dos dados é garantida pelas políticas RLS do banco. **Nunca** coloque a chave `service_role`/`secret` no projeto.

---

## 4. Publicação (GitHub Pages)

- Todo `git push` na branch `main` dispara o workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), que gera o site a partir de `frontend/` e publica em cerca de 1 minuto. O andamento aparece na aba **Actions** do repositório.
- As variáveis do Supabase ficam em **Settings → Secrets and variables → Actions → Variables**.
- O site é estático (`output: "export"`): toda a segurança dos dados fica no banco.
- As telas de detalhe usam parâmetro na URL (`/auditorias/ver/?id=...`, `/lojas/ver/?id=...`).
- `frontend/scripts/corrigir-export.mjs` roda depois do build e ajusta os nomes dos arquivos de navegação do Next 16.

---

## 5. Manutenção

- **Backup:** o Supabase faz backup diário no plano Pro. No plano gratuito, exporte periodicamente pelo painel (Database → Backups) ou com `pg_dump`.
- **Plano gratuito do Supabase:** projetos sem acesso por 7 dias são pausados. Basta reativar no painel (os dados são mantidos).
- **Quadros em branco do PDF individual** ("MOTIVO CHEFE SETOR", "MOTIVO INVENTÁRIO", "MOTIVO ALLAN") e **linhas de assinatura** do PDF consolidado: em [`frontend/lib/config.ts`](frontend/lib/config.ts). São espaços para preenchimento à mão; o sistema não grava motivos nem justificativas.
- **Atualizar dependências:** dentro de `frontend/`, `npm outdated` e depois `npm update`. Rode `npm run build` antes de publicar.
