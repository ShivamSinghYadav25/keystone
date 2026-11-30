import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/api";
import { ErrorAlert } from "../components/ui";

const EMPTY = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirm: "",
};

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to create your account"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-white">
            <ShieldCheck className="h-5 w-5 text-brand-400" />
            <span className="font-bold tracking-tight">Keystones</span>
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Create account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Customer sign-up — raise and track your own service requests.
          </p>
        </div>

        <div className="card p-6">
          <ErrorAlert message={error} onDismiss={() => setError("")} />

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">First name</span>
                <input
                  required
                  className="input"
                  value={form.firstName}
                  onChange={set("firstName")}
                  placeholder="Ada"
                />
              </label>
              <label className="block">
                <span className="label">Last name</span>
                <input
                  required
                  className="input"
                  value={form.lastName}
                  onChange={set("lastName")}
                  placeholder="Lovelace"
                />
              </label>
            </div>

            <label className="block">
              <span className="label">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                className="input"
                value={form.email}
                onChange={set("email")}
                placeholder="you@company.com"
              />
            </label>

            <label className="block">
              <span className="label">Phone</span>
              <input
                className="input"
                value={form.phone}
                onChange={set("phone")}
                placeholder="+1 555 0100"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">Password</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  className="input"
                  value={form.password}
                  onChange={set("password")}
                  placeholder="At least 8 characters"
                />
              </label>
              <label className="block">
                <span className="label">Confirm password</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  className="input"
                  value={form.confirm}
                  onChange={set("confirm")}
                  placeholder="Repeat password"
                />
              </label>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-500">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
