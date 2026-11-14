import { useState } from "react";
import { ArrowLeft, CheckCircle2, GraduationCap, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SCHOOL } from "@/shared/api/mock-data";
import { authApi } from "../api";
import { useAuth } from "../auth-context";

export function ForgotPasswordPage() {
  const { setAuthView } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setSentMessage(res.message);
      toast.success("Reset link sent (demo)", { description: res.message });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-raised">
            <GraduationCap className="size-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
            FeeDesk Campus Ledger
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{SCHOOL.name}</p>
        </div>

        <div className="surface p-6 shadow-card sm:p-8">
          {sentMessage ? (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 className="mx-auto size-12 text-success" />
              <div>
                <h2 className="text-lg font-semibold text-foreground">Check your inbox</h2>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{sentMessage}</p>
              </div>
              <div className="pt-2">
                <Button
                  variant="outline"
                  className="w-full gap-1.5"
                  onClick={() => setAuthView("login")}
                >
                  <ArrowLeft className="size-4" />
                  Return to sign in
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-foreground">Forgot Password</h2>
                <p className="text-xs text-muted-foreground">
                  Enter your registered school email address and we'll send you recovery
                  instructions.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="reset-email"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    Registered Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="teacher@feedesk.edu"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError(null);
                      }}
                      className={`pl-9 ${error ? "border-danger focus-visible:ring-danger" : ""}`}
                    />
                  </div>
                  {error && <p className="text-xs font-medium text-danger">{error}</p>}
                </div>

                <Button type="submit" disabled={loading} className="w-full font-medium">
                  {loading ? "Sending reset link…" : "Send Reset Instructions"}
                </Button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setAuthView("login")}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back to sign in
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
