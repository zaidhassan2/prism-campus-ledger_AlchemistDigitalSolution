import { supabaseAdmin } from "../../config/supabase.js";
import { mapVoucherRow } from "../vouchers/repository.js";
import { mapPaymentRow } from "../payments/repository.js";

export const dashboardRepository = {
  getVouchersForMonth: async (year, month) => {
    let query = supabaseAdmin
      .from("vouchers")
      .select("*, students(*)")
      .eq("year", year)
      .eq("month", month);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapVoucherRow);
  },

  getAllVouchers: async () => {
    const { data, error } = await supabaseAdmin.from("vouchers").select("*, students(*)");

    if (error) throw error;
    return (data || []).map(mapVoucherRow);
  },

  getRecentPayments: async (limit = 5) => {
    const { data, error } = await supabaseAdmin
      .from("payments")
      .select("*, vouchers(*, students(*)), students(*)")
      .order("payment_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map(mapPaymentRow);
  },

  getPaymentsForMonth: async (year, month) => {
    const mm = String(month).padStart(2, "0");
    const startDate = `${year}-${mm}-01`;
    // Last day of month
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${mm}-${String(lastDay).padStart(2, "0")}`;

    const { data, error } = await supabaseAdmin
      .from("payments")
      .select("*")
      .gte("payment_date", startDate)
      .lte("payment_date", endDate);

    if (error) throw error;
    return (data || []).map(mapPaymentRow);
  },
};
