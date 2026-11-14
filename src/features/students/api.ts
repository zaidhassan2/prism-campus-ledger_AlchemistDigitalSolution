import { db, delay } from "@/shared/api/mock-db";
import { apiClient, USE_MOCKS } from "@/shared/api/client";
import type { Student, StudentInput } from "@/shared/lib/types";

export const studentsApi = {
  list: async (): Promise<Student[]> => {
    if (USE_MOCKS) {
      return delay<Student[]>(db.students);
    }
    const students = await apiClient<Student[]>("/students");
    return students;
  },

  get: async (id: string): Promise<Student | null> => {
    if (USE_MOCKS) {
      return delay<Student | null>(db.students.find((s) => s.id === id) ?? null);
    }
    try {
      const student = await apiClient<Student>(`/students/${id}`);
      return student;
    } catch (err: unknown) {
      if ((err as { statusCode?: number }).statusCode === 404) return null;
      throw err;
    }
  },

  save: async (input: StudentInput): Promise<Student> => {
    if (USE_MOCKS) {
      if (db.students.some((s) => s.rollNumber === input.rollNumber && s.id !== input.id)) {
        throw new Error("Roll number already exists");
      }
      const saved: Student = { ...input, id: input.id ?? `s${Date.now()}` };
      db.students = input.id
        ? db.students.map((s) => (s.id === input.id ? saved : s))
        : [saved, ...db.students];
      return delay(saved);
    }

    if (input.id) {
      return await apiClient<Student>(`/students/${input.id}`, {
        method: "PUT",
        body: JSON.stringify(input),
      });
    }

    return await apiClient<Student>("/students", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};
