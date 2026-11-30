import { useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { ErrorAlert, SuccessAlert } from "../components/ui";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setDone("");
    setSubmitting(true);
    try {
      const { data } = await call(api, EP.auth.forgotPassword, {
        body: { email: email.trim() },
      });
      setDone(
        typeof data === "string" && data.trim()
          ? data
          : "If that address is registered, a reset link is on its way."
      );
    } catch (err) {
      setError(errorMessage(err, "Unable to send the reset link"));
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
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Forgot password</h1>
          <p className="mt-1 text-sm text-slate-500">
            We will email you a link to reset your password.
          </p>
        </div>

        <div className="card p-6">
          <ErrorAlert message={error} onDismiss={() => setError("")} />
          <SuccessAlert message={done} onDismiss={() => setDone("")} />

          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block">
              <span className="label">Email</span>
              <input
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </label>
            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? "Sending…" : "Send reset link"}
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
