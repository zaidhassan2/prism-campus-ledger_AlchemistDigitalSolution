import { supabaseAdmin } from "../../config/supabase.js";
import { mapVoucherRow } from "../vouchers/repository.js";
import { mapStudentRow } from "../students/repository.js";

export function mapPaymentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    receiptNo: row.receipt_no,
    voucherId: row.voucher_id,
    studentId: row.student_id,
    amount: Number(row.amount),
    paymentMethod:
      row.payment_method === "EasyPaisa-JazzCash" ? "EasyPaisa/JazzCash" : row.payment_method,
    paymentDate:
      typeof row.payment_date === "string" ? row.payment_date.slice(0, 10) : row.payment_date,
    notes: row.notes || "",
    createdBy: row.created_by,
    createdAt: row.created_at,
    voucher: row.vouchers ? mapVoucherRow(row.vouchers) : undefined,
    student: row.students ? mapStudentRow(row.students) : undefined,
  };
}

export const paymentsRepository = {
  /**
   * Calls the PostgreSQL RPC function 'record_payment' to atomically
   * lock the voucher, check balance, increment the receipt counter, and record payment.
   */
  recordPaymentAtomic: async ({
    voucherId,
    amount,
    paymentMethod,
    paymentDate,
    notes,
    createdBy,
  }) => {
    const { data, error } = await supabaseAdmin.rpc("record_payment", {
      p_voucher_id: voucherId,
      p_amount: amount,
      p_payment_method: paymentMethod,
      p_payment_date: paymentDate,
      p_notes: notes || null,
      p_created_by: createdBy || null,
    });

    if (error) {
      throw error;
    }

    return data;
  },

  list: async ({ from, to, method, page = 1, limit = 100 } = {}) => {
    let query = supabaseAdmin
      .from("payments")
      .select("*, vouchers(*, students(*)), students(*)", { count: "exact" })
      .order("payment_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (from) {
      query = query.gte("payment_date", from);
    }
    if (to) {
      query = query.lte("payment_date", to);
    }
    if (method && method.trim() && method !== "all") {
      const normalizedMethod = method === "EasyPaisa/JazzCash" ? "EasyPaisa/JazzCash" : method;
      query = query.eq("payment_method", normalizedMethod);
    }

    const rangeFrom = (page - 1) * limit;
    const rangeTo = rangeFrom + limit - 1;
    query = query.range(rangeFrom, rangeTo);

    const { data, count, error } = await query;
    if (error) throw error;

    return {
      payments: (data || []).map(mapPaymentRow),
      total: count || 0,
      page: Number(page),
      limit: Number(limit),
    };
  },

  findById: async (id) => {
    const { data, error } = await supabaseAdmin
      .from("payments")
      .select("*, vouchers(*, students(*)), students(*)")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return mapPaymentRow(data);
  },
};
