-- ==============================================================================
-- School Fee Management System (FeeDesk)
-- Database Schema for Supabase PostgreSQL
-- ==============================================================================

-- Enable pgcrypto extension if needed (gen_random_uuid is built into PostgreSQL 13+)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean existing objects if re-running
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS vouchers CASCADE;
DROP TABLE IF EXISTS receipt_counters CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP FUNCTION IF EXISTS record_payment(UUID, NUMERIC, TEXT, DATE, TEXT, UUID);
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- ------------------------------------------------------------------------------
-- 1. STUDENTS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    roll_number TEXT NOT NULL UNIQUE,
    class_section TEXT NOT NULL,
    monthly_fee NUMERIC NOT NULL CHECK (monthly_fee > 0),
    guardian_name TEXT,
    guardian_contact TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_students_class_section ON students(class_section);
CREATE INDEX idx_students_roll_number ON students(roll_number);
CREATE INDEX idx_students_is_active ON students(is_active);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_students_updated_at
BEFORE UPDATE ON students
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ------------------------------------------------------------------------------
-- 2. VOUCHERS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_no TEXT NOT NULL UNIQUE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    month INT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INT NOT NULL CHECK (year >= 2000),
    amount NUMERIC NOT NULL CHECK (amount > 0),
    paid_amount NUMERIC NOT NULL DEFAULT 0 CHECK (paid_amount >= 0 AND paid_amount <= amount),
    due_date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Partial', 'Paid', 'Overdue')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_student_month_year UNIQUE (student_id, month, year)
);

CREATE INDEX idx_vouchers_status ON vouchers(status);
CREATE INDEX idx_vouchers_month_year ON vouchers(year, month);
CREATE INDEX idx_vouchers_student_id ON vouchers(student_id);
CREATE INDEX idx_vouchers_due_date ON vouchers(due_date);

-- ------------------------------------------------------------------------------
-- 3. RECEIPT COUNTERS TABLE (For safe atomic sequential receipt generation)
-- ------------------------------------------------------------------------------
CREATE TABLE receipt_counters (
    year INT PRIMARY KEY,
    last_number INT NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------------------
-- 4. PAYMENTS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_no TEXT NOT NULL UNIQUE,
    voucher_id UUID NOT NULL REFERENCES vouchers(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    amount NUMERIC NOT NULL CHECK (amount > 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Bank Transfer', 'EasyPaisa/JazzCash', 'EasyPaisa-JazzCash')),
    payment_date DATE NOT NULL,
    notes TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_payments_method ON payments(payment_method);
CREATE INDEX idx_payments_voucher ON payments(voucher_id);
CREATE INDEX idx_payments_student ON payments(student_id);

-- ------------------------------------------------------------------------------
-- 5. ATOMIC PAYMENT RECORDING RPC FUNCTION
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION record_payment(
    p_voucher_id UUID,
    p_amount NUMERIC,
    p_payment_method TEXT,
    p_payment_date DATE,
    p_notes TEXT DEFAULT NULL,
    p_created_by UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_voucher vouchers%ROWTYPE;
    v_student students%ROWTYPE;
    v_payment payments%ROWTYPE;
    v_remaining NUMERIC;
    v_new_paid NUMERIC;
    v_new_status TEXT;
    v_year INT;
    v_seq INT;
    v_receipt_no TEXT;
    v_normalized_method TEXT;
BEGIN
    -- Validate payment method
    IF p_payment_method = 'EasyPaisa-JazzCash' THEN
        v_normalized_method := 'EasyPaisa/JazzCash';
    ELSE
        v_normalized_method := p_payment_method;
    END IF;

    IF v_normalized_method NOT IN ('Cash', 'Bank Transfer', 'EasyPaisa/JazzCash') THEN
        RAISE EXCEPTION 'Invalid payment method: %', p_payment_method USING ERRCODE = '22023';
    END IF;

    -- Validate amount
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Payment amount must be greater than 0' USING ERRCODE = '22003';
    END IF;

    -- 1. Lock the voucher row FOR UPDATE to prevent race conditions
    SELECT * INTO v_voucher
    FROM vouchers
    WHERE id = p_voucher_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Voucher not found' USING ERRCODE = 'P0002';
    END IF;

    -- 2. Validate student
    SELECT * INTO v_student
    FROM students
    WHERE id = v_voucher.student_id;

    -- 3. Calculate remaining balance and validate overpayment
    v_remaining := v_voucher.amount - v_voucher.paid_amount;
    IF p_amount > v_remaining THEN
        RAISE EXCEPTION 'Payment amount of % exceeds remaining balance of %', p_amount, v_remaining USING ERRCODE = '22003';
    END IF;

    -- 4. Safely generate receipt number using receipt_counters
    v_year := EXTRACT(YEAR FROM p_payment_date)::INT;
    INSERT INTO receipt_counters (year, last_number)
    VALUES (v_year, 1)
    ON CONFLICT (year)
    DO UPDATE SET last_number = receipt_counters.last_number + 1
    RETURNING last_number INTO v_seq;

    v_receipt_no := 'RCP-' || v_year::TEXT || '-' || LPAD(v_seq::TEXT, 4, '0');

    -- 5. Calculate new paid amount and status
    v_new_paid := v_voucher.paid_amount + p_amount;
    IF v_new_paid >= v_voucher.amount THEN
        v_new_status := 'Paid';
    ELSIF v_new_paid > 0 THEN
        v_new_status := 'Partial';
    ELSIF p_payment_date > v_voucher.due_date THEN
        v_new_status := 'Overdue';
    ELSE
        v_new_status := 'Pending';
    END IF;

    -- 6. Insert payment record
    INSERT INTO payments (
        receipt_no,
        voucher_id,
        student_id,
        amount,
        payment_method,
        payment_date,
        notes,
        created_by
    ) VALUES (
        v_receipt_no,
        v_voucher.id,
        v_voucher.student_id,
        p_amount,
        v_normalized_method,
        p_payment_date,
        p_notes,
        p_created_by
    ) RETURNING * INTO v_payment;

    -- 7. Update voucher record
    UPDATE vouchers
    SET paid_amount = v_new_paid,
        status = v_new_status
    WHERE id = v_voucher.id
    RETURNING * INTO v_voucher;

    -- 8. Return structured JSON with camelCase fields
    RETURN json_build_object(
        'payment', json_build_object(
            'id', v_payment.id,
            'receiptNo', v_payment.receipt_no,
            'voucherId', v_payment.voucher_id,
            'studentId', v_payment.student_id,
            'amount', v_payment.amount,
            'paymentMethod', v_payment.payment_method,
            'paymentDate', to_char(v_payment.payment_date, 'YYYY-MM-DD'),
            'notes', v_payment.notes,
            'createdAt', v_payment.created_at
        ),
        'voucher', json_build_object(
            'id', v_voucher.id,
            'voucherNo', v_voucher.voucher_no,
            'studentId', v_voucher.student_id,
            'month', v_voucher.year::TEXT || '-' || LPAD(v_voucher.month::TEXT, 2, '0'),
            'monthNumber', v_voucher.month,
            'year', v_voucher.year,
            'amount', v_voucher.amount,
            'paidAmount', v_voucher.paid_amount,
            'remainingBalance', GREATEST(0, v_voucher.amount - v_voucher.paid_amount),
            'dueDate', to_char(v_voucher.due_date, 'YYYY-MM-DD'),
            'status', v_voucher.status,
            'createdAt', v_voucher.created_at
        ),
        'student', json_build_object(
            'id', v_student.id,
            'fullName', v_student.full_name,
            'rollNumber', v_student.roll_number,
            'classSection', v_student.class_section,
            'monthlyFee', v_student.monthly_fee,
            'guardianName', v_student.guardian_name,
            'guardianContact', v_student.guardian_contact
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ------------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
-- Ensure 'authenticated' role exists (native in Supabase; created safely for standard PostgreSQL)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN 
        CREATE ROLE authenticated; 
    END IF; 
END $$;

ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipt_counters ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users (teachers / staff) full access
CREATE POLICY "Authenticated users can select students" ON students FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert students" ON students FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update students" ON students FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete students" ON students FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can select vouchers" ON vouchers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert vouchers" ON vouchers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update vouchers" ON vouchers FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete vouchers" ON vouchers FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can select payments" ON payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert payments" ON payments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update payments" ON payments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete payments" ON payments FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can select receipt_counters" ON receipt_counters FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert receipt_counters" ON receipt_counters FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update receipt_counters" ON receipt_counters FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
