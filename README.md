<div align="center">

<br />

<img src="public/brand/pixel-s.svg" alt="SmartInvoice Logo" width="56" />

# SmartInvoice

**Create, customize, and download professional PDF invoices for free — no sign-up required.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=for-the-badge&logo=postgresql)](https://neon.tech/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000?style=for-the-badge&logo=vercel)](https://vercel.com/)

<br />

> **SmartInvoice V2 is coming** — Free instant guest invoicing is live now at `/dashboard/create`, with full workspace & team tools rolling out next.

<br />

[Get Started](#-quick-start) · [Features](#-features) · [Architecture](#-architecture--security) · [Scripts](#-scripts) · [Deploy](#-deployment-vercel)

<br />

![SmartInvoice V2 Invoice Creator Preview](public/landing/readme-preview.jpg)

<br />

</div>

---

## Overview

**SmartInvoice** is an invoicing platform built for freelancers, independent businesses, and agencies.

- **Available Now (Free, No Login Required)**: Open `/dashboard/create` to build an invoice, choose from modern & classic templates (Modern, Floral, Landscape, Meadow, Midnight, Editorial, Classic, and more), upload your logo, configure tax/discounts/shipping/withholding/currency, add a calligraphic signature, and download a pixel-accurate PDF via `POST /api/invoices/preview`.
- **SmartInvoice V2 (Coming Soon)**: Unauthenticated visits to other `/dashboard/*` workspace routes display a dedicated **Coming Soon** page (`/coming-soon`) while V2 workspace features (customers, projects, tasks, time tracking, quotes, proposals, expenses, reminders, team sharing, and USD 8/month billing) are rolled out.

---

## Features

- **Guest Invoice Creator (`/dashboard/create`)**: Zero-friction invoice builder and instant PDF download without creating an account.
- **Multiple Invoice Templates**: Curated themes with WCAG-checked contrast, custom paper/ink colors, covers, business logo upload, and `Great Vibes` calligraphic signature rendering.
- **Authoritative Server-Side Totals**: Minor-unit integer arithmetic (`lib/money.ts`) with Zod validation, calendar date checks, shipping, withholding, discounts, and multi-currency precision.
- **Workspace & Team Backend (V2)**:
  - Owner, editor, and viewer roles with secret-token invitations and membership revocation.
  - Customers, Invoices, Proposals (with idempotent conversion), Quotes & Pages (with expiring hashed public share links), Expenses, Projects, Tasks, and per-actor Time Tracking.
  - CSV import/export, scheduled reminders & recurring invoice cron jobs, Razorpay payment/subscription reconciliation, and BYOK AI assistance (Gemini / OpenAI-compatible with SSRF egress guards).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 14 (App Router), React 18, TypeScript 5.2 |
| **UI & Styling** | Tailwind CSS, Radix UI / shadcn primitives, Lucide React |
| **Database & ORM** | PostgreSQL (Neon serverless) + Prisma 6 |
| **PDF Engine** | jsPDF + Chromium-backed PDF rendering (`lib/pdf-generator.ts`, `lib/pdf-chromium.ts`) |
| **Auth & Validation** | HS256 JWT (`httpOnly` cookies), bcryptjs, Google OAuth 2.0 + PKCE, ALTCHA, Zod |
| **Runtime & Testing** | Bun, Playwright, Next.js ESLint & TypeScript checks |

---

## Quick Start

### Prerequisites

- **Node.js** `>= 18.0.0`
- **Bun** `>= 1.0`
- **PostgreSQL** (e.g. Neon)

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and set at minimum:

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
JWT_SECRET="your-strong-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
ADMIN_EMAILS="curiousharsh03@gmail.com"
```

> Leave `BILLING_ENFORCE_SUBSCRIPTIONS` unset or `false` during the free guest invoice launch.

### 3. Generate Prisma client & run migrations

```bash
npx prisma generate
npx prisma migrate deploy
```

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) or jump straight to [http://localhost:3000/dashboard/create](http://localhost:3000/dashboard/create).

---

## Architecture & Security

- **Route Protection (`middleware.ts`)**: `/dashboard/create` and `/dashboard/create/*` are open for guest PDF creation; all other `/dashboard/*` routes rewrite to `/coming-soon` for unauthenticated visitors.
- **Fail-Closed Controls**:
  - `GET /api/feedback` requires explicit `ADMIN_EMAILS` membership.
  - Custom AI endpoint overrides validate HTTPS, block private/metadata IPs, disable redirects, and isolate BYOK keys to `user.actorId`.
  - Receipt and logo uploads verify magic-byte file signatures.
  - Payment and billing webhooks verify raw-body HMAC signatures and reconcile against provider state.

---

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Clean `.next`, run `prisma generate`, and build for production |
| `npm run type-check` | Run `tsc --noEmit` |
| `bun test tests/unit` | Run full backend & security unit test suite |
| `npm run test:backend:integration` | Run PostgreSQL integration, concurrency, and CSV tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |

---

## Deployment (Vercel)

1. Connect the repository to **Vercel**.
2. Configure environment variables (`DATABASE_URL`, `JWT_SECRET`, `NEXT_PUBLIC_APP_URL`, `ADMIN_EMAILS`).
3. `package.json` runs `prisma generate` in both `postinstall` and `build`, so Vercel builds `@prisma/client` cleanly before `next build`.
4. Deploy the app in the same region as your Neon PostgreSQL database (`iad1` / `us-east-2`) for lowest DB round-trip latency.
