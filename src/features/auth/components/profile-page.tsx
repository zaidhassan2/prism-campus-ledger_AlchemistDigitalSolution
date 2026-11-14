import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SCHOOL } from "@/shared/api/mock-data";
import { initials } from "@/shared/lib/fee-utils";
import { authApi } from "../api";
import { useAuth } from "../auth-context";

export function ProfilePage() {
  const { user, closeProfile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!currentPassword) {
      setError("Please enter your current password");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError("New password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    setLoading(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully", {
        description: "Your credentials have been updated (mock simulation).",
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Back button */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={closeProfile}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Dashboard
        </Button>
      </div>

      {/* Profile Overview Card */}
      <div className="surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid size-16 place-items-center rounded-2xl bg-gradient-primary font-display text-2xl font-bold text-primary-foreground shadow-raised">
            {user?.name ? initials(user.name) : "SM"}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold tracking-tight text-foreground">{user?.name}</h2>
            <p className="text-sm text-muted-foreground">{user?.email ?? "teacher@feedesk.edu"}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                <ShieldCheck className="size-3.5" />
                {user?.role}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
                <User className="size-3.5" />
                Staff ID: ACC-2026-08
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
                {SCHOOL.name}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Form (Mock) */}
      <div className="surface p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <KeyRound className="size-5 text-primary" />
              Change Password (Mock)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Update your staff account password. Demo current password is{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-primary">
                password123
              </code>
              .
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-danger/30 bg-danger-soft p-3 text-xs text-danger"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2 rounded-lg border border-success/30 bg-success-soft p-3 text-xs text-success"
          >
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Password updated successfully! Future logins will use your new password.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-4">
          {/* Current Password */}
          <div className="space-y-1.5">
            <Label htmlFor="curr-password" className="text-xs font-semibold text-muted-foreground">
              Current Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                id="curr-password"
                type={showCurrent ? "text" : "password"}
                placeholder="password123"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setError(null);
                }}
                className="pl-9 pr-10"
              />
              <button
                type="button"
                aria-label={showCurrent ? "Hide password" : "Show password"}
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <Label htmlFor="new-password" className="text-xs font-semibold text-muted-foreground">
              New Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                id="new-password"
                type={showNew ? "text" : "password"}
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError(null);
                }}
                className="pl-9 pr-10"
              />
              <button
                type="button"
                aria-label={showNew ? "Hide password" : "Show password"}
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Confirm New Password */}
          <div className="space-y-1.5">
            <Label
              htmlFor="confirm-password"
              className="text-xs font-semibold text-muted-foreground"
            >
              Confirm New Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                id="confirm-password"
                type={showConfirm ? "text" : "password"}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError(null);
                }}
                className="pl-9 pr-10"
              />
              <button
                type="button"
                aria-label={showConfirm ? "Hide password" : "Show password"}
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <Button type="submit" disabled={loading}>
              {loading ? "Updating password…" : "Update Password"}
            </Button>
            <Button type="button" variant="outline" onClick={closeProfile}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
