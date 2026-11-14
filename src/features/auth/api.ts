import { delay } from "@/shared/api/mock-db";
import { apiClient, TOKEN_STORAGE_KEY, USER_STORAGE_KEY, USE_MOCKS } from "@/shared/api/client";
import type { User } from "@/shared/lib/types";

export const DEMO_CREDENTIALS = {
  email: "teacher@feedesk.edu",
  password: "password123",
  user: {
    name: "Sana Mirza",
    email: "teacher@feedesk.edu",
    role: "Accounts Officer",
  } satisfies User,
};

const USER_KEY = USER_STORAGE_KEY;
const PASS_KEY = "feedesk_user_password";

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      if (USE_MOCKS) {
        localStorage.setItem(USER_KEY, JSON.stringify(DEMO_CREDENTIALS.user));
        return DEMO_CREDENTIALS.user;
      }
      return null;
    }
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function getStoredPassword(): string {
  if (typeof window === "undefined") return DEMO_CREDENTIALS.password;
  try {
    return localStorage.getItem(PASS_KEY) || DEMO_CREDENTIALS.password;
  } catch {
    return DEMO_CREDENTIALS.password;
  }
}

export const authApi = {
  currentUser: async (): Promise<User | null> => {
    if (USE_MOCKS) {
      return delay<User | null>(getStoredUser(), 100);
    }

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
    const cleanEmail = email.trim().toLowerCase();

    if (USE_MOCKS) {
      const currentPass = getStoredPassword();

      if (cleanEmail === DEMO_CREDENTIALS.email.toLowerCase() && password === currentPass) {
        if (typeof window !== "undefined") {
          localStorage.setItem(USER_KEY, JSON.stringify(DEMO_CREDENTIALS.user));
        }
        return delay<User>(DEMO_CREDENTIALS.user, 400);
      }

      if (
        (cleanEmail.endsWith("@feedesk.edu") || cleanEmail.endsWith("@school.edu")) &&
        password === currentPass
      ) {
        const username = cleanEmail.split("@")[0] || "teacher";
        const u: User = {
          name: username.replace(".", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          email: cleanEmail,
          role: "Teacher / Accounts",
        };
        if (typeof window !== "undefined") {
          localStorage.setItem(USER_KEY, JSON.stringify(u));
        }
        return delay<User>(u, 400);
      }

      await delay(null, 300);
      throw new Error("Invalid email or password. Please use the demo credentials provided below.");
    }

    // Real HTTP API call to backend
    const res = await apiClient<{ sessionToken: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    if (typeof window !== "undefined" && res?.sessionToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, res.sessionToken);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    }

    return res.user;
  },

  logout: async (): Promise<boolean> => {
    if (!USE_MOCKS) {
      try {
        await apiClient("/auth/logout", { method: "POST" });
      } catch {
        // Continue clearing client storage regardless
      }
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_KEY);
    }
    return delay<boolean>(true, 150);
  },

  forgotPassword: async (email: string) => {
    if (USE_MOCKS) {
      await delay(null, 400);
      if (!email || !email.includes("@")) {
        throw new Error("Please enter a valid email address.");
      }
      return {
        success: true,
        message: `Password reset instructions have been sent to ${email} (demo simulation).`,
      };
    }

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
    if (USE_MOCKS) {
      await delay(null, 400);
      const stored = getStoredPassword();
      if (currentPassword !== stored) {
        throw new Error("The current password you entered is incorrect.");
      }
      if (newPassword.length < 6) {
        throw new Error("New password must be at least 6 characters long.");
      }
      if (typeof window !== "undefined") {
        localStorage.setItem(PASS_KEY, newPassword);
      }
      return { success: true };
    }

    return await apiClient<{ message: string }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
