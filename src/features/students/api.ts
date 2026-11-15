import { apiClient } from "@/shared/api/client";
import type { Student, StudentInput } from "@/shared/lib/types";

export const studentsApi = {
  list: async (): Promise<Student[]> => {
    return await apiClient<Student[]>("/students", { params: { limit: 1000 } });
  },

  get: async (id: string): Promise<Student | null> => {
    try {
      return await apiClient<Student>(`/students/${id}`);
    } catch (err: unknown) {
      if ((err as { statusCode?: number }).statusCode === 404) return null;
      throw err;
    }
  },

  save: async (input: StudentInput): Promise<Student> => {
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
