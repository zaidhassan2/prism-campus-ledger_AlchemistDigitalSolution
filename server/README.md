# FeeDesk Backend — School Fee Management System

FeeDesk is a production-grade, secure, layered backend API for the School Fee Management System, built with **Node.js**, **Express**, and **Supabase (PostgreSQL)**. It powers a single-teacher portal for student management, monthly fee voucher generation, and atomic fee payment processing with printable receipts.

---

## 🏗 Tech Stack & Architecture

- **Runtime:** Node.js (v20+ / v22+)
- **Framework:** Express.js (ES Modules)
- **Database:** Supabase PostgreSQL with Row Level Security (RLS) & PL/pgSQL Atomic Functions
- **Validation:** Zod for all request bodies and query parameters
- **Security:** Helmet, CORS origin restriction, Express Rate Limit, Supabase JWT verification
- **Testing:** Node.js native test runner (`node:test`, `node:assert/strict`)

### Layered Architecture (Per Feature Module)

Every feature module strictly adheres to 5 independent layers:
1. **Routes (`routes.js`):** Endpoint declarations and middleware attachments.
2. **Controller (`controller.js`):** Reads requests, invokes services, sends responses. Contains zero business logic.
3. **Service (`service.js`):** Pure business rules, monetary calculations, voucher status evaluation, and entity coordination.
4. **Repository (`repository.js`):** The only layer interacting with Supabase/PostgreSQL. Transforms DB `snake_case` rows to application `camelCase`.
5. **Schema (`schema.js`):** Strict Zod schemas validating request bodies, query params, and route parameters.

```text
server/
├── src/
│   ├── modules/
│   │   ├── auth/         # routes.js, controller.js, service.js, schema.js
│   │   ├── students/     # routes.js, controller.js, service.js, repository.js, schema.js
│   │   ├── vouchers/     # routes.js, controller.js, service.js, repository.js, schema.js
│   │   ├── payments/     # routes.js, controller.js, service.js, repository.js, schema.js
│   │   └── dashboard/    # routes.js, controller.js, service.js, repository.js
│   ├── middleware/
│   │   ├── authenticate.js  # Supabase JWT token verification
│   │   ├── validate.js      # Reusable Zod schema validation
│   │   ├── errorHandler.js  # Centralized error handler with consistent response shape
│   │   └── rateLimit.js     # IP rate limiters (stricter for auth)
│   ├── config/
│   │   ├── env.js           # Startup environment variable validation
│   │   └── supabase.js      # Supabase admin (service-role) & auth clients
│   ├── utils/
│   │   ├── appError.js      # Custom operational error class
│   │   ├── asyncHandler.js  # Controller async wrapper (no try/catch duplication)
│   │   ├── money.js         # Integer-cents monetary math avoiding float drift
│   │   ├── status.js        # Dynamic voucher status evaluator
│   │   └── receiptNumber.js # Sequential number formatters
│   ├── app.js               # Express app setup and middleware configuration
│   └── server.js            # Server entrypoint with graceful shutdown
├── supabase/
│   ├── schema.sql           # Tables, constraints, indexes, RLS, and payment RPC function
│   └── seed.sql             # 40 realistic Pakistani students, vouchers, & payments
├── tests/
│   ├── api.test.js          # HTTP integration tests
│   └── business-rules.test.js # Pure business logic unit tests
├── .env.example
├── package.json
└── README.md
```

---

## 🗄 Database Schema (Supabase PostgreSQL)

### 1. `students`
Stores student records across class sections.
- `id` (`UUID`, PK, default `gen_random_uuid()`): Unique student identifier.
- `full_name` (`TEXT`, NOT NULL): Full name of the student.
- `roll_number` (`TEXT`, NOT NULL, UNIQUE): Unique school roll number (e.g. `IGS-1001`).
- `class_section` (`TEXT`, NOT NULL): Class and section (e.g. `Class 7-A`).
- `monthly_fee` (`NUMERIC`, NOT NULL, CHECK > 0): Standard monthly tuition fee.
- `guardian_name` (`TEXT`): Guardian full name.
- `guardian_contact` (`TEXT`, NOT NULL): Contact phone number.
- `is_active` (`BOOLEAN`, NOT NULL, DEFAULT true): Active student flag. Soft-deactivated if student has fee records.
- `created_at` / `updated_at` (`TIMESTAMPTZ`): Timestamps (auto-updated by trigger).

### 2. `vouchers`
Stores generated monthly fee vouchers.
- `id` (`UUID`, PK, default `gen_random_uuid()`): Unique voucher ID.
- `voucher_no` (`TEXT`, NOT NULL, UNIQUE): Formatted number: `VCH-YYYY-MM-0001`.
- `student_id` (`UUID`, NOT NULL, FK -> `students.id` ON DELETE RESTRICT).
- `month` (`INT`, NOT NULL, CHECK 1-12): Fee month (1 to 12).
- `year` (`INT`, NOT NULL, CHECK >= 2000): Fee year (e.g. 2026).
- `amount` (`NUMERIC`, NOT NULL, CHECK > 0): Expected fee amount.
- `paid_amount` (`NUMERIC`, NOT NULL, DEFAULT 0, CHECK `paid_amount BETWEEN 0 AND amount`).
- `due_date` (`DATE`, NOT NULL): Due date (typically the 10th of the month).
- `status` (`TEXT`, NOT NULL, CHECK IN `('Pending', 'Partial', 'Paid', 'Overdue')`).
- `created_at` (`TIMESTAMPTZ`, NOT NULL, DEFAULT `now()`).
- **Unique Constraint:** `(student_id, month, year)` ensures a student never receives duplicate vouchers for the same billing cycle.

### 3. `payments`
Stores atomic fee collection events.
- `id` (`UUID`, PK, default `gen_random_uuid()`): Unique payment record ID.
- `receipt_no` (`TEXT`, NOT NULL, UNIQUE): Generated sequential receipt: `RCP-YYYY-0001`.
- `voucher_id` (`UUID`, NOT NULL, FK -> `vouchers.id` ON DELETE RESTRICT).
- `student_id` (`UUID`, NOT NULL, FK -> `students.id` ON DELETE RESTRICT).
- `amount` (`NUMERIC`, NOT NULL, CHECK > 0): Collected amount in PKR.
- `payment_method` (`TEXT`, NOT NULL, CHECK IN `('Cash', 'Bank Transfer', 'EasyPaisa/JazzCash', 'EasyPaisa-JazzCash')`).
- `payment_date` (`DATE`, NOT NULL): Date payment was received.
- `notes` (`TEXT`): Optional notes or bank transaction reference.
- `created_by` (`UUID`): Authenticated user ID.
- `created_at` (`TIMESTAMPTZ`, NOT NULL, DEFAULT `now()`).

### 4. `receipt_counters`
Year-partitioned atomic counter table for sequential receipt numbering.
- `year` (`INT`, PK): Calendar year (e.g. 2026).
- `last_number` (`INT`, NOT NULL, DEFAULT 0): The highest receipt sequence generated.

### 5. Atomic RPC Function: `record_payment(...)`
Implemented in `supabase/schema.sql` as a PL/pgSQL function running in a single transaction:
1. Locks the voucher row using `SELECT ... FOR UPDATE` to block concurrent conflicting payments.
2. Validates positive amount and ensures `amount <= (voucher.amount - voucher.paid_amount)`.
3. Upserts and locks the `receipt_counters` row for the payment year, returning `last_number + 1`.
4. Generates formatted receipt number `RCP-YYYY-0001`.
5. Inserts payment into `payments`.
6. Updates `vouchers.paid_amount` and computes new status (`Paid` if balance is 0, `Partial` if partially paid, `Overdue` if past due date).
7. Returns complete JSON payload containing `{ payment, voucher, student }`.

### 6. Row Level Security (RLS)
All tables have RLS enabled with policies granting `SELECT`, `INSERT`, `UPDATE`, and `DELETE` exclusively to authenticated users (`TO authenticated USING (true)`). The backend connects via the Supabase Service Role Key to execute server-controlled queries and stored procedures.

---

## ⚡ Business Rules Implementation

1. **Dynamic Voucher Status Calculation (`server/src/utils/status.js`):**
   - Paid: `paid_amount >= amount`
   - Partial: `0 < paid_amount < amount` (on or before due date)
   - Pending: `paid_amount = 0` (on or before due date)
   - Overdue: `paid_amount < amount` AND current date > due date
   - Status is recalculated on reads so vouchers transition to `Overdue` immediately after midnight of the due date without requiring a cron job.

2. **Idempotent Voucher Generation (`server/src/modules/vouchers/service.js`):**
   - Given a `month`, `year`, and optional `classSection`, the service queries existing student vouchers for that billing month.
   - It filters active students and generates vouchers **only for those without one**.
   - Duplicates are skipped gracefully without aborting the transaction.
   - Returns `{ created: N, skipped: M }`.
   - Voucher numbers follow `VCH-YYYY-MM-0001`.

3. **Atomic Payment Execution & Concurrency Safety:**
   - Handled exclusively via the `record_payment` Postgres RPC function.
   - Voucher row lock prevents double-spend race conditions.
   - Receipt counter lock guarantees monotonic, gapless receipt numbers.
   - Rejects overpayment with HTTP 422 `UNPROCESSABLE_ENTITY`.

4. **Zero-Floating-Point Currency Precision (`server/src/utils/money.js`):**
   - Financial totals, balances, and aggregations convert PKR to integer cents (scaled by 100).
   - Prevents IEEE 754 precision issues (e.g. `0.1 + 0.2 = 0.30000000000000004`).

5. **Student Protection (Soft Deletion):**
   - Students with existing vouchers cannot be hard-deleted.
   - Deleting a student with vouchers deactivates them (`is_active = false`), preserving financial integrity and audit history.

---

## 🚀 Setup Guide (Step-by-Step)

### Prerequisites
- **Node.js** v20.x or v22.x
- **npm** v10.x
- A free **Supabase** account (https://supabase.com)

### Step 1: Create Supabase Project
1. Log in to [Supabase](https://app.supabase.com) and click **New Project**.
2. Name the project (e.g., `feedesk-campus-ledger`) and set a strong database password.
3. Choose your preferred region.

### Step 2: Run Database Schema & Seed Data
1. In the Supabase Dashboard, open the **SQL Editor** from the left navigation.
2. Open `server/supabase/schema.sql` (or `supabase/schema.sql`), copy the entire SQL script, paste it into the SQL Editor, and click **Run**.
3. Open `server/supabase/seed.sql` (or `supabase/seed.sql`), paste the script into the SQL Editor, and click **Run**.
   *This seeds 40 realistic Pakistani students across 7 classes, 40 November 2026 fee vouchers (Paid, Partial, Pending, Overdue), and 26 payments with receipts.*

### Step 3: Create the Teacher User in Supabase Auth
1. In Supabase Dashboard, navigate to **Authentication** -> **Users**.
2. Click **Add User** -> **Create User**.
3. Enter:
   - Create an authenticated teacher user in Supabase Dashboard (**Authentication > Users > Add User**).
   - Use the created credentials to log into the application.
   - **Auto Confirm User:** Checked (Yes)
4. (Optional) In **User Metadata**, add:
   ```json
   {
     "name": "Sana Mirza",
     "role": "Accounts Officer"
   }
   ```

### Step 4: Configure Environment Variables
Copy `.env.example` to `.env` in both `server/` and the root project:

```bash
# In server/
cp server/.env.example server/.env
```

Retrieve your Supabase API keys from **Project Settings** -> **API**:
- `SUPABASE_URL`: Your Project URL (e.g. `https://xyzcompany.supabase.co`)
- `SUPABASE_ANON_KEY`: Your Project `anon` / `public` API key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Project `service_role` / `secret` key

Example `server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173,http://localhost:3000

SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Example root `.env`:
```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_USE_MOCKS=false
```

### Step 5: Install & Start Server and Client

1. **Install and run the backend:**
   ```bash
   cd server
   npm install
   npm run dev
   ```
   *The server runs on `http://localhost:5000`.*

2. **In a second terminal, run the frontend:**
   ```bash
   npm install
   npm run dev
   ```
   *The React frontend runs on `http://localhost:5173`.*

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Accounts Officer / Teacher | `teacher@feedesk.edu` (created in Supabase) | Configured in Supabase |

*Note: All backend authentication strictly verifies JWTs with Supabase Auth. Hardcoded fallback credentials or tokens return 401.*

---

## 📡 API Endpoint Reference (`/api/v1`)

All endpoints respond with the unified response wrapper:
- **Success:** `{ success: true, data: ..., meta?: { page, limit, total } }`
- **Error:** `{ success: false, error: { code, message, details? } }`

### 1. Authentication
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Sign in with email & password | No (Rate Limited) |
| `POST` | `/api/v1/auth/logout` | Invalidate session | Yes |
| `GET` | `/api/v1/auth/me` | Current teacher profile | Yes |
| `POST` | `/api/v1/auth/change-password` | Update account password | Yes |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset | No |

**Login Request Example:**
```json
POST /api/v1/auth/login
{
  "email": "teacher@feedesk.edu",
  "password": "your-teacher-password"
}
```
**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "sessionToken": "eyJhbGci...",
    "user": {
      "id": "uuid-here",
      "name": "Sana Mirza",
      "email": "teacher@feedesk.edu",
      "role": "Accounts Officer"
    }
  }
}
```

### 2. Students
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/students?search=&classSection=&page=1&limit=100` | List students with search & class filters |
| `GET` | `/api/v1/students/:id` | Student detail including fee history |
| `POST` | `/api/v1/students` | Create new student |
| `PUT` | `/api/v1/students/:id` | Update student details |
| `DELETE` | `/api/v1/students/:id` | Delete (or soft-deactivate if vouchers exist) |

**Create Student Request Example:**
```json
POST /api/v1/students
{
  "fullName": "Zunaira Tariq",
  "rollNumber": "IGS-1045",
  "classSection": "Class 7-A",
  "monthlyFee": 7000,
  "guardianName": "Tariq Mahmood",
  "guardianContact": "0300-9876543"
}
```

### 3. Vouchers
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/vouchers?search=&classSection=&status=&month=&year=` | Filterable vouchers list |
| `GET` | `/api/v1/vouchers/months` | Distinct list of billing months (e.g. `["2026-09", "2026-10", "2026-11"]`) |
| `GET` | `/api/v1/vouchers/:id` | Single voucher with calculated balance & status |
| `POST` | `/api/v1/vouchers/generate/preview` | Preview count of vouchers to be created |
| `POST` | `/api/v1/vouchers/generate` | Batch create vouchers (skips existing) |

**Generate Vouchers Request Example:**
```json
POST /api/v1/vouchers/generate
{
  "month": "2026-12",
  "classSection": "Class 8-A"
}
```
**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "created": 5,
    "skipped": 2,
    "vouchers": [...]
  }
}
```

### 4. Payments
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/payments` | Atomically record fee payment |
| `GET` | `/api/v1/payments?from=&to=&method=&page=1&limit=100` | List payments with date & method filters |
| `GET` | `/api/v1/payments/:id` | Receipt details for print layout |

**Record Payment Request Example:**
```json
POST /api/v1/payments
{
  "voucherId": "10000000-0000-0000-0000-000000000019",
  "amount": 3500,
  "paymentDate": "2026-11-14",
  "paymentMethod": "Cash",
  "notes": "Second installment received at desk"
}
```
**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid-payment",
    "receiptNo": "RCP-2026-0027",
    "voucherId": "10000000-0000-0000-0000-000000000019",
    "amount": 3500,
    "paymentMethod": "Cash",
    "paymentDate": "2026-11-14",
    "voucher": {
      "id": "10000000-0000-0000-0000-000000000019",
      "voucherNo": "VCH-2026-11-0019",
      "amount": 7500,
      "paidAmount": 7500,
      "remainingBalance": 0,
      "status": "Paid"
    }
  }
}
```

### 5. Dashboard & Reports
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/dashboard/summary?month=2026-11` | Financial summary, defaulters, charts, payment split |
| `GET` | `/api/v1/reports/summary?month=2026-11` | Reports and receipts summary |

---

## 🧪 Manual Verification & Test Steps

Follow these steps in the UI or via API client to verify all core business rules:

1. **Voucher Generation Does Not Duplicate:**
   - Go to **Fee Vouchers** (`/vouchers`).
   - Click **Generate Monthly Vouchers**.
   - Select Month: `November` and Year: `2026`.
   - Observe the preview displays `0 vouchers to be created` because all students already have vouchers for November 2026.
   - Click Generate: The response indicates `0 created` and skipped existing students without error.
   - Now select Month: `December` and Year: `2026`.
   - Observe the preview displays `40 vouchers to be created`.
   - Click Generate: All 40 vouchers are created with numbers `VCH-2026-12-0001` to `VCH-2026-12-0040`.

2. **Partial Payment Keeps Correct Remaining Balance:**
   - Find student `Daniyal Hashmi` (`IGS-1024`, Fee: 7,000, Paid: 4,000, Balance: 3,000).
   - Click **Collect**.
   - Enter `1500` and click **Save Payment**.
   - Verify: Voucher `paidAmount` becomes `5500`, `remainingBalance` updates to `1500`, and status remains `Partial`.

3. **Overpayment is Rejected:**
   - Attempt to record a payment of `5000` on the remaining balance of `1500`.
   - Verify: The system rejects the request with HTTP 422 `Payment amount of 5000 exceeds remaining balance of 1500`.

4. **Receipt Number Increments Sequentially:**
   - Collect the remaining `1500` for Daniyal Hashmi.
   - Note the receipt number generated (e.g. `RCP-2026-0027`).
   - Immediately collect another payment for another student.
   - Verify: The new receipt number is strictly incremented to `RCP-2026-0028`.

5. **Overdue Status Appears Dynamically After Due Date:**
   - Inspect vouchers with due date `2026-11-10` where balance > 0 (e.g. `VCH-2026-11-0033`).
   - Because today is past November 10th, status displays as `Overdue` (red badge).
   - Inspect vouchers with due date `2026-11-25` where balance > 0 (e.g. `VCH-2026-11-0027`).
   - Because November 25th is in the future, status displays as `Pending` (amber badge).

6. **Dashboard Totals Match Vouchers:**
   - Open **Dashboard** (`/`).
   - Check `Total Expected`, `Total Collected`, and `Total Pending`.
   - Summing `Total Collected` + `Total Pending` equals `Total Expected`.
   - The defaulters count accurately matches students with `remainingBalance > 0`.
