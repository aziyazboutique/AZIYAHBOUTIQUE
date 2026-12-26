# Aziyah Boutique — Boutique Moments

Full-stack fashion commerce and boutique management monorepo uniting a **Next.js Customer Website**, **Next.js + shadcn/ui Admin Dashboard**, **React Native + Expo Android App**, and a **NestJS + Prisma + PostgreSQL Modular Monolith API**.

## Monorepo Layout

```text
e:\AZIYAH BOUTIQUE
├── apps/
│   ├── api/         # NestJS REST API (/api/v1) + Prisma + PostgreSQL + Swagger (/api/docs)
│   ├── web/         # Customer Storefront (Next.js App Router, Tailwind CSS, Zustand, TanStack Query)
│   ├── admin/       # Admin Dashboard (Next.js App Router, Recharts BI, RBAC, Inventory, Invoices)
│   └── mobile/      # Android App (React Native + Expo Router, Secure/Offline Cache, Biometrics)
├── packages/
│   └── shared/      # Shared TypeScript DTOs, enums, design tokens, and formatters
├── docker-compose.yml
└── .env.example
```

## Quick Start

### 1. Environment Configuration
Copy `.env.example` to `.env` (already prepared for local development).
Note: `docker-compose.yml` binds PostgreSQL to host port `5433` by default so it does not conflict with an existing local PostgreSQL instance on `5432`.

### 2. Start PostgreSQL (Docker) & Initialize Database
```powershell
docker compose up -d
npm install
npm run build:shared
npm run prisma:generate
npm --workspace=@aziyah/api run prisma:push
npm run prisma:seed
```

### 3. Run Applications
```powershell
# Terminal 1: NestJS API (http://localhost:4000/api/v1 | Swagger: http://localhost:4000/api/docs)
npm run dev:api

# Terminal 2: Customer Website (http://localhost:3000)
npm run dev:web

# Terminal 3: Admin Dashboard (http://localhost:3001)
npm run dev:admin

# Terminal 4: Expo Android App
npm --prefix apps/mobile install
npm run dev:mobile
```

## Demo Credentials (Seeded)
- **Admin:** `admin@aziyahboutique.com` / `Admin@12345`
- **Manager:** `manager@aziyahboutique.com` / `Manager@12345`
- **Customer:** `customer@aziyahboutique.com` / `Customer@12345`
- **Sample Coupons:** `BOUTIQUE10` (10% off above ₹5,000), `AZIYAH500` (₹500 off above ₹2,500)
- **Sample Tracking Order:** `AZB-2026-1001`

## Swappable Adapters
- **Payments (`PAYMENT_PROVIDER`):** Defaults to `mock` (`MockRazorpayAdapter` with full HMAC-SHA256 signature verification). Set `PAYMENT_PROVIDER=razorpay` with `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` for live Razorpay.
- **Media Storage (`STORAGE_PROVIDER`):** Defaults to `local` (saves to `apps/api/uploads/`). Set `STORAGE_PROVIDER=cloudinary` with `CLOUDINARY_*` variables for Cloudinary CDN uploads.

## Verification Commands
```powershell
npm run typecheck
npm run test:api
npm run build
```
