import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/shared/api/query-keys";
import type { User } from "@/shared/lib/types";
import { authApi, getStoredUser } from "./api";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authView: "app" | "login" | "forgot-password" | "profile";
  setAuthView: (view: "app" | "login" | "forgot-password" | "profile") => void;
  login: (credentials: { email: string; password: string }) => Promise<User>;
  logout: (reason?: "manual" | "inactivity") => Promise<void>;
  openProfile: () => void;
  closeProfile: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Inactivity timeout: 15 minutes (900,000 ms)
const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() =>
    typeof window !== "undefined" ? getStoredUser() : null,
  );
  const [isLoading, setIsLoading] = useState(() =>
    typeof window !== "undefined" && getStoredUser() ? false : true,
  );
  const [authView, setAuthView] = useState<"app" | "login" | "forgot-password" | "profile">("app");
  const lastActivityRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Check initial user and validate active session
  useEffect(() => {
    authApi
      .currentUser()
      .then((u) => {
        setUser(u);
        if (!u) {
          setAuthView("login");
        } else {
          setAuthView("app");
        }
      })
      .catch(() => {
        setUser(null);
        setAuthView("login");
      })
      .finally(() => setIsLoading(false));
  }, []);

  // Inactivity tracking
  useEffect(() => {
    if (!user) return;

    const resetTimer = () => {
      lastActivityRef.current = Date.now();
    };

    const checkInactivity = () => {
      const idleTime = Date.now() - lastActivityRef.current;
      if (idleTime >= INACTIVITY_TIMEOUT_MS) {
        // Auto sign-out
        logout("inactivity");
      } else {
        // Schedule next check
        timerRef.current = setTimeout(
          checkInactivity,
          Math.min(30000, INACTIVITY_TIMEOUT_MS - idleTime),
        );
      }
    };

    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));

    timerRef.current = setTimeout(checkInactivity, 60000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const login = async (creds: { email: string; password: string }) => {
    const loggedIn = await authApi.login(creds);
    setUser(loggedIn);
    setAuthView("app");
    lastActivityRef.current = Date.now();
    queryClient.setQueryData(qk.user, loggedIn);
    return loggedIn;
  };

  const logout = async (reason: "manual" | "inactivity" = "manual") => {
    await authApi.logout();
    setUser(null);
    setAuthView("login");
    queryClient.setQueryData(qk.user, null);

    if (reason === "inactivity") {
      toast.warning("Auto signed out due to inactivity", {
        description: "You were idle for more than 15 minutes. Please sign in again to continue.",
        duration: 8000,
      });
    } else {
      toast.info("Signed out successfully", {
        description: "You have been logged out of FeeDesk.",
      });
    }
  };

  const openProfile = () => setAuthView("profile");
  const closeProfile = () => setAuthView("app");

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        authView,
        setAuthView,
        login,
        logout,
        openProfile,
        closeProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
