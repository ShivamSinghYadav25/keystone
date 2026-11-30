import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { ErrorAlert, SuccessAlert } from "../components/ui";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setDone("");

    if (!token) {
      setError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await call(api, EP.auth.resetPassword, {
        body: { token, newPassword },
      });
      setDone(
        typeof data === "string" && data.trim()
          ? data
          : "Password updated. You can sign in now."
      );
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (err) {
      setError(errorMessage(err, "Unable to reset your password"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-white">
            <ShieldCheck className="h-5 w-5 text-brand-400" />
            <span className="font-bold tracking-tight">Keystones</span>
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Reset password</h1>
          <p className="mt-1 text-sm text-slate-500">Choose a new password.</p>
        </div>

        <div className="card p-6">
          <ErrorAlert message={error} onDismiss={() => setError("")} />
          <SuccessAlert message={done} onDismiss={() => setDone("")} />

          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block">
              <span className="label">New password</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="label">Confirm new password</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                className="input"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? "Updating…" : "Update password"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-500">
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
