# Aziyah Boutique — Boutique Moments

Full-stack fashion commerce and boutique management monorepo uniting a **Next.js Customer Website**, **Next.js Admin Dashboard**, **React Native + Expo Android App**, and a **NestJS + Prisma + PostgreSQL Modular Monolith API** — runnable on **one single port** (`server.mjs`).

## Unified Single-Port Routing

When running via `npm run dev` or `npm start` (default port `4000`, or Render's `$PORT`):

- `/` — Customer Website (`@aziyah/web`)
- `/admin` — Admin Dashboard (`@aziyah/admin`, `basePath: '/admin'`)
- `/api/v1` — NestJS REST API (`@aziyah/api`)
- `/api/docs` — Swagger API Docs
- `/catalog/*` & `/uploads/*` — Product & Uploaded Media Assets

## Monorepo Layout

```text
e:\AZIYAH BOUTIQUE
├── server.mjs       # Unified single-port gateway (Web + Admin + API)
├── render.yaml      # Single-service Render Blueprint
├── apps/
│   ├── api/         # NestJS REST API (/api/v1) + Prisma + PostgreSQL
│   ├── web/         # Customer Storefront (Next.js App Router)
│   ├── admin/       # Admin Dashboard (Next.js App Router, basePath /admin)
│   └── mobile/      # Android App (React Native + Expo Router)
├── packages/
│   └── shared/      # Shared TypeScript DTOs, enums, tokens, and EN/TA/HI i18n
├── docker-compose.yml
└── .env.example
```

## Quick Start (Single Port)

```powershell
npm install
npm run build
npm start          # Production single-port at http://localhost:4000
# or:
npm run dev        # Development single-port with hot reload
```

## Render Single-Service Deployment

- **Build Command:** `npm install --include=dev && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/v1/health`

## Database & Mobile Commands

```powershell
npm run prisma:generate
npx prisma db push --schema=apps/api/prisma/schema.prisma
npm run prisma:seed
npm run dev:mobile
```

## Demo Credentials (Seeded)
- **Admin (`/admin/login`):** `admin@aziyahboutique.com` / `Admin@12345`
- **Manager:** `manager@aziyahboutique.com` / `Manager@12345`
- **Customer (`/auth/login`):** `customer@aziyahboutique.com` / `Customer@12345`
