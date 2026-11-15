# Roadmap
- [x] Design system, dashboard, students pages
- [x] Vouchers, payments, receipts pages
- [x] Restructure: feature folders (students, vouchers, payments, dashboard, receipts, auth) with api/hooks/components; shared UI folder
- [x] Async API layer (studentsApi.list, vouchersApi.generate, paymentsApi.create); pages use hooks
- [x] Removed all mock/dummy data; students, vouchers, payments, months and dashboard read from Supabase via the API
- [x] Business calcs in one utils file; consistent field names (remainingBalance, status, paymentMethod, paymentDate)
