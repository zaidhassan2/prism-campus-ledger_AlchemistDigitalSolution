import { supabaseAdmin } from "../../config/supabase.js";
import { mapStudentRow } from "../students/repository.js";

export function mapVoucherRow(row) {
  if (!row) return null;
  const monthStr = `${row.year}-${String(row.month).padStart(2, "0")}`;
  const amount = Number(row.amount);
  const paidAmount = Number(row.paid_amount || 0);

  return {
    id: row.id,
    voucherNo: row.voucher_no,
    studentId: row.student_id,
    month: monthStr,
    monthNumber: row.month,
    year: row.year,
    amount,
    paidAmount,
    remainingBalance: Math.max(0, amount - paidAmount),
    dueDate: typeof row.due_date === "string" ? row.due_date.slice(0, 10) : row.due_date,
    status: row.status,
    createdAt: row.created_at,
    student: row.students ? mapStudentRow(row.students) : undefined,
  };
}

export const vouchersRepository = {
  list: async ({ search, classSection, month, year, page = 1, limit = 500 } = {}) => {
    let query = supabaseAdmin
      .from("vouchers")
      .select("*, students!inner(*)", { count: "exact" })
      .order("year", { ascending: false })
      .order("month", { ascending: false })
      .order("voucher_no", { ascending: true });

    if (year) {
      query = query.eq("year", Number(year));
    }
    if (month) {
      query = query.eq("month", Number(month));
    }

    if (classSection && classSection.trim() && classSection !== "all") {
      query = query.eq("students.class_section", classSection.trim());
    }

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      query = query.or(
        `voucher_no.ilike.${term},students.full_name.ilike.${term},students.roll_number.ilike.${term}`,
      );
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) throw error;

    return {
      vouchers: (data || []).map(mapVoucherRow),
      total: count || 0,
      page: Number(page),
      limit: Number(limit),
    };
  },

  findById: async (id) => {
    const { data, error } = await supabaseAdmin
      .from("vouchers")
      .select("*, students(*)")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return mapVoucherRow(data);
  },

  getExistingStudentIdsForMonth: async (month, year) => {
    const { data, error } = await supabaseAdmin
      .from("vouchers")
      .select("student_id")
      .eq("month", month)
      .eq("year", year);

    if (error) throw error;
    return new Set((data || []).map((v) => v.student_id));
  },

  getActiveStudents: async (classSection) => {
    let query = supabaseAdmin.from("students").select("*").eq("is_active", true);

    if (classSection && classSection.trim()) {
      query = query.eq("class_section", classSection.trim());
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapStudentRow);
  },

  getVoucherCountForMonth: async (year, month) => {
    const { count, error } = await supabaseAdmin
      .from("vouchers")
      .select("id", { count: "exact", head: true })
      .eq("year", year)
      .eq("month", month);

    if (error) throw error;
    return count || 0;
  },

  insertBatch: async (vouchers) => {
    if (!vouchers.length) return [];
    const rows = vouchers.map((v) => ({
      voucher_no: v.voucherNo,
      student_id: v.studentId,
      month: v.monthNumber,
      year: v.year,
      amount: v.amount,
      paid_amount: 0,
      due_date: v.dueDate,
      status: v.status,
    }));

    const { data, error } = await supabaseAdmin
      .from("vouchers")
      .insert(rows)
      .select("*, students(*)");

    if (error) throw error;
    return (data || []).map(mapVoucherRow);
  },

  getDistinctMonths: async () => {
    const { data, error } = await supabaseAdmin
      .from("vouchers")
      .select("year, month")
      .order("year", { ascending: false })
      .order("month", { ascending: false });

    if (error) throw error;

    const set = new Set();
    const months = [];
    (data || []).forEach((row) => {
      const m = `${row.year}-${String(row.month).padStart(2, "0")}`;
      if (!set.has(m)) {
        set.add(m);
        months.push(m);
      }
    });

    return months.sort();
  },
};
