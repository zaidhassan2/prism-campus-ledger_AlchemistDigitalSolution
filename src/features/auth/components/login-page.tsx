import { useState } from "react";
import { Eye, EyeOff, GraduationCap, Lock, Mail, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SCHOOL } from "@/shared/api/mock-data";
import { DEMO_CREDENTIALS } from "../api";
import { useAuth } from "../auth-context";

export function LoginPage() {
  const { login, setAuthView } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errs.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address";
    }
    if (!password) {
      errs.password = "Password is required";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const user = await login({ email, password });
      toast.success(`Signed in as ${user.name}`, {
        description: "Welcome back to FeeDesk Campus Ledger",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to sign in";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    setFieldErrors({});
    setError(null);
    toast.info("Demo credentials loaded", {
      description: "Click 'Sign In' or modify to test validation.",
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* School & App Branding */}
        <div className="text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-raised">
            <GraduationCap className="size-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
            FeeDesk Campus Ledger
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{SCHOOL.name} · Accounts Portal</p>
        </div>

        {/* Login Card */}
        <div className="surface p-6 shadow-card sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-foreground">Sign In</h2>
            <p className="text-xs text-muted-foreground">
              Enter your staff credentials to access student fee management.
            </p>
          </div>

          {/* Wrong-credentials error alert */}
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs text-danger"
            >
              <ShieldAlert className="size-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <p className="font-semibold">Authentication Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-muted-foreground">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  placeholder="teacher@feedesk.edu"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    setError(null);
                  }}
                  className={`pl-9 ${fieldErrors.email ? "border-danger focus-visible:ring-danger" : ""}`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-xs font-medium text-danger">{fieldErrors.email}</p>
              )}
            </div>

            {/* Password Field with Show/Hide Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold text-muted-foreground">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => setAuthView("forgot-password")}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    setError(null);
                  }}
                  className={`pl-9 pr-10 ${fieldErrors.password ? "border-danger focus-visible:ring-danger" : ""}`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs font-medium text-danger">{fieldErrors.password}</p>
              )}
            </div>

            {/* Submit Button with Loading State */}
            <Button type="submit" disabled={loading} className="w-full mt-2 font-medium">
              {loading ? "Signing in…" : "Sign In to FeeDesk"}
            </Button>
          </form>

          {/* Demo Credentials Hint */}
          <div className="mt-6 rounded-lg border border-primary/25 bg-accent/60 p-4 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-accent-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                Demo Credentials Hint
              </span>
              <button
                type="button"
                onClick={handleFillDemo}
                className="font-semibold text-primary hover:underline hover:opacity-90"
              >
                Auto-fill
              </button>
            </div>
            <div className="space-y-1 text-muted-foreground font-mono text-[11px]">
              <p>
                Email: <span className="font-bold text-foreground">teacher@feedesk.edu</span>
              </p>
              <p>
                Password: <span className="font-bold text-foreground">password123</span>
              </p>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Role: Accounts Officer (Sana Mirza)
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Protected educational ledger · Unauthorized access prohibited
        </p>
      </div>
    </div>
  );
}
