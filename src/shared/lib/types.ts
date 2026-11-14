export type VoucherStatus = "Pending" | "Paid" | "Overdue" | "Partial";
export type PaymentMethod = "Cash" | "Bank Transfer" | "EasyPaisa/JazzCash";

export interface Student {
  id: string;
  fullName: string;
  rollNumber: string;
  classSection: string;
  monthlyFee: number;
  guardianName: string;
  guardianContact: string;
}
export type StudentInput = Omit<Student, "id"> & { id?: string | undefined };

/** Stored voucher record (what the backend persists). */
export interface VoucherRecord {
  id: string;
  voucherNo: string;
  studentId: string;
  month: string; // YYYY-MM
  amount: number;
  paidAmount: number;
  dueDate: string; // YYYY-MM-DD
}
/** Voucher as returned by the API, with derived fields. */
export interface Voucher extends VoucherRecord {
  remainingBalance: number;
  status: VoucherStatus;
  student: Student;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  voucherId: string;
  studentId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  notes?: string | undefined;
}
export interface Payment extends PaymentRecord {
  student: Student;
  voucher: Voucher;
}
export type PaymentInput = Pick<
  PaymentRecord,
  "voucherId" | "amount" | "paymentMethod" | "paymentDate" | "notes"
>;

export interface User {
  name: string;
  role: string;
  email?: string;
  avatar?: string;
}
