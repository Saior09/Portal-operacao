# Painel Operacional

Painel interno para acompanhar o atendimento (N1/N2/N3) de um conjunto de clientes: cada
cliente tem seus ambientes, suas versões de sistema e seus chamados (issues) em aberto,
com histórico de atualizações e aviso automático de chamado parado.

## Funcionalidades

- **Clientes e ambientes**: cada cliente tem um ou mais ambientes (nome + versão) e um
  link de monitoramento (Grafana).
- **Chamados (issues)** por cliente, com:
  - categoria — Infraestrutura, Chamados N2, Monitoramento, RTC, Sob Demanda, Atualização
    de Versão;
  - status — Pendente, Aguardando cliente, Resolvido;
  - vínculo entre chamados (ex.: um chamado local que gerou um chamado N2 correspondente);
  - histórico de atualizações (updates), cada uma com autor e data.
- **Sino de notificações**: lista, agrupados por cliente, os chamados parados há mais
  tempo sem atualização, atualizando a cada 5 minutos.
- **Papéis de usuário**: Residente, Consultor, N2, N3, Relacionamento e Gestor. Acesso
  completo (a todos os clientes) é reservado a N2, N3, Relacionamento e Gestor; os demais
  veem só os clientes atribuídos a eles.
- **Admin**: tela de gestão de usuários (criação, papel, clientes atribuídos) e de clientes.
- **Autenticação** por e-mail/senha (NextAuth + Prisma), com troca de senha pelo próprio
  usuário.
- **Modo escuro** (next-themes).

## Stack

- [Next.js 14](https://nextjs.org/) (App Router) + TypeScript
- [Prisma](https://www.prisma.io/) + PostgreSQL
- [NextAuth](https://authjs.dev/) (credenciais, com Prisma Adapter)
- Tailwind CSS + shadcn/ui (Radix UI)
- Deploy: [Railway](https://railway.app/) (`railway.toml`, com `trustHost` para rodar atrás do proxy da plataforma)

## Como rodar localmente

```bash
npm install
cp .env.example .env     # preencha DATABASE_URL, AUTH_SECRET e NEXTAUTH_URL
npx prisma migrate dev
npm run db:seed          # opcional: dados iniciais
npm run dev               # http://localhost:3000
```

Variáveis de ambiente (`.env`):

| Variável | O que é |
|---|---|
| `DATABASE_URL` | Conexão PostgreSQL |
| `AUTH_SECRET` | Chave do NextAuth (gere com `openssl rand -base64 32`) |
| `NEXTAUTH_URL` | URL pública da aplicação (em produção, a URL do Railway) |

## Deploy

Configurado para o [Railway](https://railway.app/) via `railway.toml`. O NextAuth roda
com `trustHost: true` para funcionar corretamente atrás do proxy reverso da plataforma.
