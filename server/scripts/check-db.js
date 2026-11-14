import { supabaseAdmin } from "../src/config/supabase.js";

async function checkDatabase() {
  console.log("=== SUPABASE DATABASE CONNECTION CHECK ===");
  
  // 1. Check tables exist & count rows
  const tables = ["students", "vouchers", "payments", "receipt_counters"];
  const tableResults = {};

  for (const table of tables) {
    const { count, error } = await supabaseAdmin
      .from(table)
      .select("*", { count: "exact", head: true });

    if (error) {
      console.error(`❌ Table '${table}' check failed:`, error.message);
      tableResults[table] = { exists: false, error: error.message };
    } else {
      console.log(`✔ Table '${table}': EXISTS (row count: ${count})`);
      tableResults[table] = { exists: true, count };
    }
  }

  // 2. Check record_payment RPC exists
  // Call with invalid/zero amount to test if function is found
  const { data, error: rpcError } = await supabaseAdmin.rpc("record_payment", {
    p_voucher_id: "00000000-0000-0000-0000-000000000000",
    p_amount: 0,
    p_payment_method: "Cash",
    p_payment_date: "2026-11-14",
  });

  // If function does not exist, code is 42883 or message includes "Could not find the function"
  if (rpcError && (rpcError.code === "42883" || rpcError.message.includes("Could not find the function"))) {
    console.error("❌ RPC function 'record_payment' does not exist:", rpcError.message);
  } else {
    // If it threw 22003 (Payment amount must be greater than 0) or P0002 (Voucher not found), the function exists!
    console.log("✔ RPC function 'record_payment': EXISTS and callable");
  }

  // 3. Confirm students count is about 40
  const studentsCount = tableResults.students?.count ?? 0;
  if (studentsCount >= 35 && studentsCount <= 45) {
    console.log(`✔ Seed verification: students count is ${studentsCount} (~40 expected)`);
  } else {
    console.warn(`⚠ Seed warning: students count is ${studentsCount} (expected ~40)`);
  }

  console.log("=== ALL DATABASE CHECKS COMPLETE ===");
}

checkDatabase().catch((err) => {
  console.error("Fatal database check error:", err.message);
  process.exit(1);
});
