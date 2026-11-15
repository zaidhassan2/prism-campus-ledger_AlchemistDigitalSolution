import { apiClient, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from "@/shared/api/client";
import type { User } from "@/shared/lib/types";

const USER_KEY = USER_STORAGE_KEY;

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export const authApi = {
  currentUser: async (): Promise<User | null> => {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return null;

    try {
      const user = await apiClient<User>("/auth/me");
      if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      }
      return user;
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
  },

  login: async ({ email, password }: { email: string; password: string }): Promise<User> => {
    const res = await apiClient<{ sessionToken: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });

    if (typeof window !== "undefined" && res?.sessionToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, res.sessionToken);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    }

    return res.user;
  },

  logout: async (): Promise<boolean> => {
    try {
      await apiClient("/auth/logout", { method: "POST" });
    } catch {
      // Continue clearing client storage regardless
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_KEY);
    }
    return true;
  },

  forgotPassword: async (email: string) => {
    return await apiClient<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email: email.trim() }),
    });
  },

  changePassword: async ({
    currentPassword,
    newPassword,
  }: {
    currentPassword: string;
    newPassword: string;
  }) => {
    return await apiClient<{ message: string }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
