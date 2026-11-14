// Single source of mock data. Replace these with API calls later.
import type { PaymentMethod, PaymentRecord, Student, VoucherRecord } from "@/shared/lib/types";
import { receiptNumber, voucherNumber } from "@/shared/lib/fee-utils";

export const SCHOOL = {
  name: "Iqbal Grammar School",
  address: "Block C, Gulberg III, Lahore",
  phone: "042-35761234",
};
export const TODAY = "2026-11-14";
export const CLASSES = [
  "Class 6-A",
  "Class 6-B",
  "Class 7-A",
  "Class 7-B",
  "Class 8-A",
  "Class 9-A",
  "Class 10-A",
];
export const MONTHS = ["2026-09", "2026-10", "2026-11"];

const first = [
  "Ayesha",
  "Muhammad Ali",
  "Hamza",
  "Fatima",
  "Zainab",
  "Usman",
  "Hira",
  "Bilal",
  "Maryam",
  "Abdullah",
  "Sana",
  "Ahmed",
  "Iqra",
  "Hassan",
  "Mahnoor",
  "Saad",
  "Areeba",
  "Talha",
  "Noor",
  "Haris",
  "Laiba",
  "Fahad",
  "Eman",
  "Daniyal",
  "Rida",
  "Shahzaib",
  "Alishba",
  "Umer",
  "Anaya",
  "Rayyan",
  "Khadija",
  "Zain",
  "Mustafa",
  "Zehra",
  "Bilawal",
  "Kinza",
  "Farhan",
  "Bisma",
  "Waqas",
  "Aleena",
];
const last = [
  "Khan",
  "Raza",
  "Qureshi",
  "Malik",
  "Sheikh",
  "Butt",
  "Chaudhry",
  "Siddiqui",
  "Abbasi",
  "Javed",
  "Mirza",
  "Hashmi",
];
const guardians = [
  "Tariq",
  "Imran",
  "Asif",
  "Khalid",
  "Nadeem",
  "Shahid",
  "Rashid",
  "Arshad",
  "Waseem",
  "Naveed",
];
const fees: Record<string, number> = {
  "Class 6-A": 6500,
  "Class 6-B": 6500,
  "Class 7-A": 7000,
  "Class 7-B": 7000,
  "Class 8-A": 7500,
  "Class 9-A": 8500,
  "Class 10-A": 9000,
};

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const mockStudents: Student[] = first.map((f, i) => {
  const l = last[i % last.length];
  const cls = CLASSES[i % CLASSES.length]!;
  return {
    id: `s${i + 1}`,
    fullName: `${f} ${l}`,
    rollNumber: `IGS-${String(1001 + i)}`,
    classSection: cls,
    monthlyFee: fees[cls],
    guardianName: `${guardians[i % guardians.length]} ${l}`,
    guardianContact: `03${String(0 + (i % 5))}${i % 10}-${String(4000000 + Math.floor(rnd() * 5999999))}`,
  };
});

export const mockVouchers: VoucherRecord[] = [];
export const mockPayments: PaymentRecord[] = [];
const methods: PaymentMethod[] = ["Cash", "Bank Transfer", "EasyPaisa/JazzCash"];
let vSeq = 1,
  rSeq = 1;

MONTHS.forEach((m, mi) => {
  const isCurrent = mi === MONTHS.length - 1;
  mockStudents.forEach((s, si) => {
    // For the current month, alternate due dates for unpaid vouchers so both Pending and Overdue exist
    const dueDate = isCurrent && si % 4 === 2 ? `${m}-25` : `${m}-10`;
    const v: VoucherRecord = {
      id: `v${vSeq}`,
      voucherNo: voucherNumber(m, vSeq),
      studentId: s.id,
      month: m,
      amount: s.monthlyFee,
      paidAmount: 0,
      dueDate,
    };
    vSeq++;
    const r = rnd();
    let paid = 0;
    if (r < (isCurrent ? 0.45 : 0.8)) {
      paid = s.monthlyFee;
    } else if (r < (isCurrent ? 0.65 : 0.9)) {
      paid = Math.round((s.monthlyFee * (0.3 + rnd() * 0.4)) / 500) * 500;
    }
    if (paid > 0) {
      v.paidAmount = paid;
      const day = String(1 + Math.floor(rnd() * (isCurrent ? 13 : 25))).padStart(2, "0");
      mockPayments.push({
        id: `p${rSeq}`,
        receiptNo: receiptNumber(2026, rSeq),
        voucherId: v.id,
        studentId: s.id,
        amount: paid,
        paymentMethod: methods[(si + rSeq) % methods.length]!,
        paymentDate: `${m}-${day}`,
      });
      rSeq++;
    }
    mockVouchers.push(v);
  });
});
mockPayments.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
