import { db, delay } from "@/shared/api/mock-db";
import type { Student, StudentInput } from "@/shared/lib/types";

export const studentsApi = {
  list: () => delay<Student[]>(db.students),
  get: (id: string) => delay<Student | null>(db.students.find((s) => s.id === id) ?? null),
  save: async (input: StudentInput) => {
    if (db.students.some((s) => s.rollNumber === input.rollNumber && s.id !== input.id)) throw new Error("Roll number already exists");
    const saved: Student = { ...input, id: input.id ?? `s${Date.now()}` };
    db.students = input.id ? db.students.map((s) => (s.id === input.id ? saved : s)) : [saved, ...db.students];
    return delay(saved);
  },
};
