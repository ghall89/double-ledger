# double-ledger

A double-entry bookkeeping app. Create ledgers, build a chart of accounts, and post balanced journal entries.

## Features

- **Ledgers** — each with its own currency; can be archived
- **Chart of accounts** — hierarchical accounts of type asset, liability, equity, income, or expense, with optional codes
- **Journal entries** — two or more lines that must sum to zero; posted atomically
- **Void and amend** — entries are never edited in place. Voiding marks an entry as voided; amending voids the original and posts a replacement that links back to it
- **Balances and registers** — per-account balances (rolled up through child accounts) and filtered entry lists
- **Auth** — email/password accounts; all data is scoped to its owner

## Stack

- [SvelteKit](https://svelte.dev/docs/kit) + Svelte 5, TypeScript
- [Tailwind CSS](https://tailwindcss.com) 4 + [daisyUI](https://daisyui.com) 5
- [PostgreSQL](https://www.postgresql.org) via [Drizzle ORM](https://orm.drizzle.team) and `postgres.js`
- [Better Auth](https://www.better-auth.com)

## Getting started

Requires Node.js, pnpm, and a running PostgreSQL server.

```sh
pnpm install
cp .env.example .env
```

Fill in `.env`:

| Variable             | Description                                                                   |
| -------------------- | ----------------------------------------------------------------------------- |
| `DATABASE_URL`       | Postgres connection string                                                    |
| `ORIGIN`             | App base URL, e.g. `http://localhost:5173`                                    |
| `BETTER_AUTH_SECRET` | Token signing secret; 32+ high-entropy characters (`openssl rand -base64 32`) |

Create the database and run migrations, then start the dev server:

```sh
createdb double_ledger
pnpm db:migrate
pnpm dev
```

Open http://localhost:5173 and register an account.

## Scripts

| Command            | Description                                       |
| ------------------ | ------------------------------------------------- |
| `pnpm dev`         | Start the dev server                              |
| `pnpm build`       | Build for production                              |
| `pnpm preview`     | Preview the production build                      |
| `pnpm check`       | Type-check with `svelte-check`                    |
| `pnpm lint`        | Run Prettier and ESLint checks                    |
| `pnpm format`      | Format with Prettier                              |
| `pnpm db:generate` | Generate a migration from schema changes          |
| `pnpm db:migrate`  | Apply pending migrations                          |
| `pnpm db:push`     | Push the schema directly (no migration; dev only) |
| `pnpm db:studio`   | Open Drizzle Studio                               |
| `pnpm auth:schema` | Regenerate the Better Auth schema                 |

## Project structure

```
src/
  lib/
    components/          UI components (sidebar, modals, ledger views)
    server/
      auth.ts            Better Auth config
      db/schema/         Drizzle tables (auth, ledger)
      repositories/      Data access, always scoped by owner
      services/          Business rules: validation, balancing, void/amend
    accounts.ts          Account types and normal-balance helpers
    money.ts             Fixed-point amount parsing and formatting
  routes/
    (auth)/              Login and registration
    (app)/               Authenticated app: ledgers and their accounts/entries
drizzle/                 SQL migrations
```

## Accounting model

- Line amounts are signed: **positive is a debit, negative is a credit**. An entry balances when its lines sum to zero.
- Amounts are stored as `numeric(19, 4)` and handled in code as `bigint` minor units (4 decimal places) to avoid floating-point error.
- Assets and expenses are debit-normal; liabilities, equity, and income are credit-normal. Balances are displayed in each account's normal sign.
- Ownership is enforced in the schema with composite foreign keys on `(id, owner_id)`, so a line can't reference another user's account or ledger.
