# FeeDesk — School Fee Management System

A full-stack school fee management portal for teachers to manage students, generate monthly fee vouchers, record payments atomically, and print receipts.

---

## Overview

FeeDesk is designed for a single teacher who signs in and:

- Manages a roster of students across multiple class sections.
- Generates monthly fee vouchers in bulk (skips duplicates, never fails the whole batch).
- Records payments atomically via a PostgreSQL stored procedure — no double payments, no race conditions, no duplicate receipt numbers.
- Tracks voucher status (Pending / Partial / Paid / Overdue) recomputed at read time using the Asia/Karachi timezone.
- Prints professional fee challans and receipts.
- Views a dashboard with collection summaries, class-wise breakdowns, and payment trends.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TanStack Router v1, TanStack Query v5, Tailwind CSS, Radix UI, Recharts |
| Backend | Node.js (v20+), Express 4, ES Modules |
| Database | PostgreSQL via Supabase (Row Level Security, PL/pgSQL) |
| Validation | Zod (backend), TypeScript strict mode (frontend) |
| Security | Helmet, CORS origin restriction, express-rate-limit, Supabase JWT |
| Build | Vite + TanStack Start (Nitro) |
| Testing | Vitest (frontend), Node.js native `node:test` (backend) |

---

## Features

- Teacher login via Supabase Auth (JWT)
- Student CRUD with soft-delete for students who have fee history
- Bulk monthly voucher generation (idempotent — skips already-generated vouchers)
- Atomic payment recording via `record_payment` PostgreSQL RPC (locks row, validates balance, inserts payment, updates voucher status in one transaction)
- Concurrency-safe receipt numbering using `receipt_counters` table
- Voucher status auto-computed at read time using Asia/Karachi timezone (no cron required)
- Dashboard: total collected/pending, class-wise breakdown, collection rate, payment method split, monthly chart
- Fee voucher and receipt printing (browser print dialog)
- Mock data mode (`VITE_USE_MOCKS=true`) for offline development without a backend

---

## Repository Structure

```
prism-campus-ledger/
├── src/                          # React frontend (TanStack Start)
│   ├── features/
│   │   ├── auth/                 # Login, auth context, hooks, api
│   │   ├── students/             # Student list, form, detail, api
│   │   ├── vouchers/             # Voucher list, generate modal, api
│   │   ├── payments/             # Payment recording, api
│   │   ├── receipts/             # Challan/receipt print dialog
│   │   └── dashboard/            # Summary cards, charts, api
│   ├── shared/
│   │   ├── api/                  # apiClient, mock-db, mock-data
│   │   ├── lib/                  # fee-utils.ts (all business calculations), types.ts
│   │   └── ui/                   # Shared UI components (AppShell, StatCard, etc.)
│   ├── routes/                   # TanStack Router file-based routes
│   └── styles.css                # Design tokens (colors, fonts, radii, shadows)
├── server/                       # Node.js + Express backend
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/             # routes, controller, service, schema
│   │   │   ├── students/         # routes, controller, service, repository, schema
│   │   │   ├── vouchers/         # routes, controller, service, repository, schema
│   │   │   ├── payments/         # routes, controller, service, repository, schema
│   │   │   └── dashboard/        # routes, controller, service, repository
│   │   ├── middleware/           # authenticate, validate, errorHandler, rateLimit
│   │   ├── config/               # env.js (Zod), supabase.js (admin + auth clients)
│   │   ├── utils/                # status.js, money.js, receiptNumber.js, appError.js, asyncHandler.js
│   │   ├── app.js                # Express app (exported, no listen)
│   │   └── server.js             # app.listen for local development only
│   ├── api/
│   │   └── index.js              # Vercel serverless entry point
│   ├── supabase/
│   │   ├── schema.sql            # Tables, constraints, indexes, RLS, record_payment RPC
│   │   └── seed.sql              # 40 students + Nov 2026 vouchers and payments
│   ├── tests/
│   │   ├── api.test.js           # Express HTTP integration tests
│   │   └── business-rules.test.js # Status, money, numbering unit tests
│   ├── vercel.json               # Backend Vercel serverless config
│   ├── .env.example
│   └── README.md                 # Backend-specific documentation
├── vercel.json                   # Frontend Vercel SPA catch-all rewrite
├── .env.example                  # Frontend environment variable template
└── README.md                     # This file
```

---

## Local Setup

### Prerequisites

- Node.js v20 or later
- npm v9 or later
- A Supabase project (free tier works)

### 1. Clone the repository

```bash
git clone https://github.com/your-org/prism-campus-ledger.git
cd prism-campus-ledger
```

### 2. Install dependencies

```bash
# Frontend
npm install

# Backend
cd server && npm install && cd ..
```

### 3. Configure environment variables

```bash
# Root (frontend)
cp .env.example .env

# Backend
cp server/.env.example server/.env
```

Edit `server/.env` and fill in your Supabase credentials:

```bash
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Edit `.env` for the frontend:

```bash
VITE_API_URL=http://localhost:5000/api/v1
VITE_USE_MOCKS=false
```

### 4. Set up the database

In the Supabase SQL Editor, run in order:

1. `server/supabase/schema.sql` — creates all tables, indexes, RLS policies, and the `record_payment` RPC.
2. `server/supabase/seed.sql` — inserts 40 sample Pakistani students with Nov 2026 vouchers and payments.

Then create the teacher account in Supabase Auth (Authentication > Users > Invite User) using an email and password.

> **Important Supabase settings:** Go to Authentication > Providers > Email and disable "Enable email confirmations". Go to Authentication > Settings and disable "Enable sign ups" to prevent unauthorized registrations.

### 5. Run locally

```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
npm run dev
```

The frontend runs at `http://localhost:5173` and the backend at `http://localhost:5000`.

---

## Deployment to Vercel

Deploy as two separate Vercel projects from the same repository. Deploy the backend first.

> **Frontend Architecture Choice (Nitro `vercel` Preset):**
> We pick the Nitro `vercel` preset because TanStack Start uses Nitro as its SSR bundling engine; the `vercel` preset natively emits `.vercel/output/` (Vercel Build Output API v3) with serverless edge/Node SSR functions (`functions/__server.func`) and static assets (`static/`), providing true server-rendered HTML for deep links without client-side 404s or synthetic SPA fallbacks.

### Step 1: Deploy the backend

1. Create a new Vercel project from this repository.
2. Set the **Root Directory** to `server`.
3. Set **Framework Preset** to `Other`.
4. Vercel will detect `server/vercel.json` automatically and route all traffic to `api/index.js`.
5. Add all backend environment variables (see table below).
6. Deploy. Note the production URL (e.g., `https://feedesk-api.vercel.app`).

### Step 2: Deploy the frontend

1. Create a second Vercel project from the same repository.
2. Set the **Root Directory** to `.` (repo root).
3. Set **Framework Preset** to `Other`.
4. Set **Build Command** to `npm run build` (runs `NITRO_PRESET=vercel vite build`).
5. Leave **Output Directory** default (Vercel automatically detects `.vercel/output`).
6. Add `VITE_API_URL` pointing to your deployed backend URL: `https://feedesk-api.vercel.app/api/v1`.
7. Set `VITE_USE_MOCKS` to `false`.
8. Deploy.

### Step 3: Update backend CORS

After the frontend is deployed, go back to the backend Vercel project settings and update `CLIENT_ORIGIN` with your frontend URL:

```
CLIENT_ORIGIN=https://feedesk.vercel.app,https://feedesk-preview.vercel.app
```

Then redeploy the backend.

---

## Environment Variables

### Frontend (Vercel Project: feedesk-client)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the deployed backend API | `https://feedesk-api.vercel.app/api/v1` |
| `VITE_USE_MOCKS` | Set to `false` for production | `false` |

### Backend (Vercel Project: feedesk-api)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Local dev port (Vercel ignores this) | `5000` |
| `NODE_ENV` | Environment mode | `production` |
| `CLIENT_ORIGIN` | Comma-separated allowed frontend origins | `https://feedesk.vercel.app` |
| `SUPABASE_URL` | Supabase project URL | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase anon/public key | `eyJ...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key — NEVER expose to client | `eyJ...` |

> The `SUPABASE_SERVICE_ROLE_KEY` is used only in `server/src/config/supabase.js`. It never appears in any `VITE_` variable or in the client bundle (verified against `.output/public/`).

---

## Database Schema

### Table: `students`

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PRIMARY KEY, default gen_random_uuid() |
| `full_name` | text | NOT NULL |
| `roll_number` | text | UNIQUE, NOT NULL |
| `class_section` | text | NOT NULL |
| `monthly_fee` | numeric(10,2) | NOT NULL, CHECK > 0 |
| `guardian_contact` | text | |
| `is_active` | boolean | DEFAULT true |
| `created_at` | timestamptz | DEFAULT now() |
| `updated_at` | timestamptz | DEFAULT now() (auto-updated by trigger) |

### Table: `vouchers`

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PRIMARY KEY |
| `voucher_no` | text | UNIQUE, NOT NULL |
| `student_id` | uuid | FK → students.id |
| `month` | integer | CHECK 1–12, NOT NULL |
| `year` | integer | NOT NULL |
| `amount` | numeric(10,2) | NOT NULL, CHECK > 0 |
| `paid_amount` | numeric(10,2) | DEFAULT 0, CHECK BETWEEN 0 AND amount |
| `due_date` | date | NOT NULL |
| `status` | text | CHECK IN ('Pending','Partial','Paid','Overdue') |
| `created_at` | timestamptz | DEFAULT now() |

Unique constraint on `(student_id, month, year)` — one voucher per student per month.

### Table: `payments`

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PRIMARY KEY |
| `receipt_no` | text | UNIQUE, NOT NULL |
| `voucher_id` | uuid | FK → vouchers.id |
| `student_id` | uuid | FK → students.id |
| `amount` | numeric(10,2) | NOT NULL, CHECK > 0 |
| `payment_method` | text | CHECK IN ('Cash','Bank Transfer','EasyPaisa-JazzCash') |
| `payment_date` | date | NOT NULL |
| `notes` | text | |
| `created_by` | text | |
| `created_at` | timestamptz | DEFAULT now() |

### Table: `receipt_counters`

| Column | Type | Constraints |
|---|---|---|
| `year` | integer | PRIMARY KEY |
| `last_number` | integer | NOT NULL, DEFAULT 0 |

Used by the `record_payment` PL/pgSQL RPC to generate concurrency-safe receipt numbers.

### Relations

```
students (1) ──< vouchers (many)
students (1) ──< payments (many)
vouchers (1) ──< payments (many)
receipt_counters (1 row per year)
```

### Stored Procedure: `record_payment`

An atomic PL/pgSQL function that:

1. Locks the target voucher row (`SELECT ... FOR UPDATE`).
2. Rejects if `amount <= 0` or `amount > remaining balance`.
3. Atomically increments `receipt_counters` for the payment year (`INSERT ... ON CONFLICT DO UPDATE`).
4. Inserts the payment record with the generated receipt number.
5. Updates `voucher.paid_amount` and `voucher.status`.
6. Returns the full payment and updated voucher in one transaction.

---

## API Endpoints

All endpoints are prefixed with `/api/v1`. All except `/auth/login` and `/health` require a valid `Authorization: Bearer <token>` header.

### Auth

| Method | Path | Description | Protected |
|---|---|---|---|
| POST | `/auth/login` | Sign in with email + password, returns session token | No |
| POST | `/auth/logout` | Invalidate session | Yes |
| GET | `/auth/me` | Return current teacher profile | Yes |
| POST | `/auth/change-password` | Update password | Yes |

### Students

| Method | Path | Description | Protected |
|---|---|---|---|
| GET | `/students` | List students (search, classSection, page, limit) | Yes |
| GET | `/students/:id` | Get student by ID with fee history | Yes |
| POST | `/students` | Create student | Yes |
| PUT | `/students/:id` | Update student | Yes |
| DELETE | `/students/:id` | Soft-delete if has vouchers, hard-delete otherwise | Yes |

### Vouchers

| Method | Path | Description | Protected |
|---|---|---|---|
| GET | `/vouchers` | List vouchers (search, classSection, status, month, year, page, limit) | Yes |
| GET | `/vouchers/months` | List distinct month/year combinations that have vouchers | Yes |
| GET | `/vouchers/:id` | Get single voucher with payment history | Yes |
| POST | `/vouchers/generate` | Generate monthly vouchers (idempotent) | Yes |
| POST | `/vouchers/generate/preview` | Preview generation without committing | Yes |

### Payments

| Method | Path | Description | Protected |
|---|---|---|---|
| POST | `/payments` | Record a payment atomically via RPC | Yes |
| GET | `/payments` | List payments with filters | Yes |
| GET | `/payments/:id` | Get payment by ID | Yes |

### Dashboard

| Method | Path | Description | Protected |
|---|---|---|---|
| GET | `/dashboard/summary` | Full financial summary (totals, class-wise, chart, defaulters) | Yes |
| GET | `/dashboard/reports` | Same data aliased for the reports view | Yes |

### Health

| Method | Path | Description | Protected |
|---|---|---|---|
| GET | `/health` | Liveness check | No |

---

## Business Rules

1. **Voucher status** is computed on the server at read time, never stored as stale. Status uses Asia/Karachi timezone (`server/src/utils/status.js`).
2. **Voucher generation** is idempotent: existing vouchers for a (student, month, year) combination are skipped, never duplicated. The response reports `created` and `skipped` counts.
3. **Payments are atomic**: the `record_payment` PostgreSQL RPC runs the full payment flow in one transaction with row locking. Overpayments and amounts ≤ 0 are rejected by the database function.
4. **Receipt numbers** follow the format `RCP-YYYY-0001` and increment per year using the `receipt_counters` table inside the same transaction as the payment insert.
5. **Voucher numbers** follow the format `VCH-YYYY-MM-0001`.
6. **Money** is handled as `numeric` in PostgreSQL and as integer-paise in JavaScript utilities (`server/src/utils/money.js`). Floating-point arithmetic is never used for monetary totals.
7. **Soft-delete**: students who have associated vouchers cannot be hard-deleted. They are deactivated (`is_active = false`) instead.

---

## Running Tests

### Frontend tests (Vitest)

```bash
npm test -- --run
```

Expected: 2 test files, 5 tests, all pass.

### Backend tests (Node.js native test runner)

```bash
cd server
npm test
```

Expected: 9 unit tests (business rules) + 7 integration tests = 16 tests total, all pass.

> Note: The integration tests in `api.test.js` test the Express routing and middleware layer without a live Supabase connection. Business-rule tests in `business-rules.test.js` are fully self-contained.

---

## Demo Login

All authentication strictly requires a real Supabase Auth account. There are zero hardcoded fallback credentials or mock tokens in the backend code in any environment.

For demonstration and reviewing, provision a real teacher account in your Supabase Dashboard (**Authentication > Users > Add User**):

| Field | Value |
|---|---|
| Email | `teacher@feedesk.edu` |
| Password | `<configured_password>` (e.g. provided securely to reviewer) |

> **Offline Preview Mode:** If reviewing without a live backend or Supabase database, set `VITE_USE_MOCKS=true` in `.env` to explore all UI features with local in-memory mock data.

---

## Security Notes

- The `SUPABASE_SERVICE_ROLE_KEY` is used exclusively in `server/src/config/supabase.js`. It is not referenced in any `VITE_` variable and does not appear in the built client bundle.
- All routes except `/auth/login` and `/health` require a valid Supabase JWT (`authenticate` middleware verified with `supabaseAuth.auth.getUser(token)`).
- Hardcoded fallback tokens (`demo-token`, `mock-jwt-*`) are completely rejected with HTTP 401.
- Zod validation covers all request bodies, path parameters, and query parameters.
- Error responses in `production` mode (`NODE_ENV=production`) strip stack traces and internal messages from 500-level responses.
- Helmet sets security headers on all responses. JSON body size is capped at 1 MB.
- Login endpoint has its own tighter rate limit (10 req/15 min) in addition to the general limiter.
- Row Level Security is enabled on all Supabase tables. Policies allow only authenticated users.

### Required Supabase Auth settings

Go to **Authentication > Providers > Email** in the Supabase dashboard and:

- Disable "Enable email confirmations" (the teacher account should work immediately).
- Disable "Enable sign ups" under **Authentication > Settings** to prevent unauthorized registrations.
- The only valid user is the teacher account you create manually via "Add User".

### Token storage

The auth token is stored in `localStorage` under the key `feedesk_user`. It is cleared on sign-out and on any 401 response from the API (`src/shared/api/client.ts` clears storage and dispatches `auth:unauthorized` to redirect to `/login`).

---

## Known Limitations

| Limitation | Detail |
|---|---|
| Token in localStorage | The Supabase JWT access token is stored in browser `localStorage` (`feedesk_user`). While standard for Single-Page/Universal applications, storing tokens in localStorage exposes them to potential XSS attacks compared to `httpOnly` secure cookies. |
| Per-instance rate limiter | `express-rate-limit` uses an in-memory store per serverless lambda instance. Under multi-instance or autoscaling Vercel serverless traffic, rate limits apply per container rather than as a global cluster total. For global cluster enforcement under high volume, plug in a Redis store (`rate-limit-redis`). |
| Supabase free-tier pausing | Free-tier Supabase projects automatically pause after 7 consecutive days of inactivity. When paused, backend API requests to the database will fail or time out until the project is manually unpaused in the Supabase dashboard. |
| Single-teacher design | The platform is architected for a single school teacher or accounts officer. It does not provide multi-tenancy, cross-school data partitioning, or granular teacher-vs-admin role-based access control. |
| No automated SMS/email alerts | Overdue vouchers are computed dynamically at read time based on the due date and Karachi timezone, but automated parent notifications (SMS/WhatsApp/email) are not built-in. |
