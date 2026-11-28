# AVAX HUB — Avalanche Ecosystem Explorer & Mini Wallet

> **Discover. Connect. Explore Avalanche.**
>
> *Disclaimer: AVAX HUB is an independent ecosystem discovery platform and non-custodial wallet interface. It is not officially owned, operated, audited, or endorsed by Ava Labs or the Avalanche Foundation. Listing on AVAX HUB does not constitute investment advice, security certification, or endorsement.*

---

## Features

- **Home Dashboard (`/`)**: Hero with global search, live Avalanche C-Chain / Fuji RPC metrics (block height, gas price, network status, AVAX spot price via CoinGecko), ecosystem category cards, curated dApps, verified ERC-20 tokens, featured Project Passports, and recently added projects.
- **Unified Explore (`/explore`) & dApp Explorer (`/dapps`, `/dapps/[slug]`)**: Filter by category, network (C-Chain Mainnet / Fuji Testnet), verification status, project status, featured flag, and keyword search. Safe external launch confirmation modal displaying destination domain.
- **Token Explorer (`/tokens`, `/tokens/[address]`)**: Real on-chain ERC-20 reads (`name()`, `symbol()`, `decimals()`, `totalSupply()`) via `viem`, paired with CoinGecko market quotes and historical charts where indexed. Explicitly distinguishes `Not indexed` vs `Unavailable` without fabricating prices.
- **NFT Explorer (`/nfts`, `/nfts/[slug]`)**: Curated Avalanche NFT collection directory with Snowtrace contract links, plus a connected wallet NFT section with a pluggable provider interface (`NFT_PROVIDER_API_KEY`) and honest unavailable state when unconfigured.
- **Project Discovery, Passports & Submissions (`/projects`, `/projects/[slug]`, `/submit-project`)**: Dedicated Project Passports with three strictly separated statuses (`Listed`, `Official Links Checked`, `Contract Verified`). Validated public submission form (`Zod`, HTTPS-only URLs, rate-limited) entering a `PENDING` moderation queue.
- **Integrated Non-Custodial Mini Wallet (`/wallet`)**: Connect MetaMask, Core, or other injected EVM wallets via Wagmi + viem. Default network is **Fuji Testnet (`43113`)**. Includes live AVAX & ERC-20 balances, Receive QR code (`qrcode.react`), Send AVAX with live gas estimation + explicit confirmation dialog + Snowtrace receipt tracking, and an honest transaction history indexer notice.
- **Ecosystem Analytics (`/analytics`)**: Live block height, gas price, recent blocks, recent transactions, and a live transactions-per-block Recharts visualization sourced directly from Avalanche RPC.
- **Protected Admin Portal (`/admin`)**: Server-side HMAC-signed HTTP-only session auth (`AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) to approve/reject submissions, toggle featured status, update verification badges, and inspect the audit log.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons, Framer Motion, Recharts
- **Blockchain**: `viem`, `wagmi`, `@tanstack/react-query` — Avalanche C-Chain (`43114`) & Fuji Testnet (`43113`)
- **Backend & Database**: Next.js Route Handlers, Prisma ORM (`provider = "postgresql"`), Zod, PGlite embedded PostgreSQL fallback for zero-Docker local development
- **Testing**: Vitest, React Testing Library, TypeScript strict checking, ESLint

---

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Generate Prisma Client**:
   ```bash
   npm run db:generate
   ```

3. **Configure environment variables**:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   By default, `USE_LOCAL_PGLITE=true` runs a persistent local PostgreSQL 16 engine in `./prisma/pgdata` with zero external database setup required, and automatically initializes tables and curated Avalanche seed data on first request.

   To connect to a remote/managed PostgreSQL instance instead, set `USE_LOCAL_PGLITE=false`, configure `DATABASE_URL`, and run:
   ```bash
   npm run db:push
   npm run db:seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Run checks & tests**:
   ```bash
   npm run typecheck
   npm run test
   npm run lint
   npm run build
   ```

---

## Deployment (Vercel + Managed PostgreSQL)

1. Provision a managed PostgreSQL database (Neon, Supabase, RDS, or Prisma Postgres).
2. Set environment variables in Vercel:
   - `DATABASE_URL` (PostgreSQL connection string)
   - `USE_LOCAL_PGLITE=false`
   - `NEXT_PUBLIC_APP_URL`
   - `NEXT_PUBLIC_DEFAULT_CHAIN_ID=43113` (or `43114` for production mainnet default)
   - `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
   - Optional: `COINGECKO_API_KEY`, `NFT_PROVIDER_API_KEY`, `TX_INDEXER_API_KEY`
3. Run `npx prisma db push && npm run db:seed` against your production database.
4. Deploy with `vercel --prod`.

---

## Security Guarantees

- Never requests, accesses, or stores private keys or seed phrases.
- Never signs or broadcasts transactions without explicit user confirmation.
- Strict server-side Zod validation (HTTPS-only URLs, EVM address regex, rate limiting).
- Admin routes enforce server-side HMAC-signed HTTP-only cookie verification.
- Private API keys remain strictly server-side.
