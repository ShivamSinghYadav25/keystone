import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../lib/constants";
import {
  EmptyState,
  ErrorAlert,
  PageHeader,
  Spinner,
  SuccessAlert,
} from "../components/ui";

export default function Users() {
  const { user: currentUser, refresh } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await call(api, EP.auth.users);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (row, role) => {
    if (role === row.role) return;
    if (
      !window.confirm(
        `Change ${row.email} from ${row.role} to ${role}? Their permissions update immediately.`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setError("");
    try {
      await call(api, EP.auth.updateRole, {
        params: { id: row.id },
        body: { role },
      });
      setNotice(`${row.email} is now ${role}.`);
      await load();
      if (currentUser?.id === row.id) await refresh();
    } catch (err) {
      setError(errorMessage(err, "Unable to change the role"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Users & roles"
        subtitle="Assign application roles. Permissions follow the role immediately."
        actions={
          <button type="button" onClick={load} className="btn-secondary">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />
      <SuccessAlert message={notice} onDismiss={() => setNotice("")} />

      {loading ? (
        <Spinner label="Loading users…" />
      ) : rows.length === 0 ? (
        <EmptyState title="No users registered yet" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold text-slate-900">
                    {[row.firstName, row.lastName].filter(Boolean).join(" ") || "—"}
                    {currentUser?.id === row.id ? (
                      <span className="ml-2 text-xs font-normal text-brand-600">
                        you
                      </span>
                    ) : null}
                  </td>
                  <td>{row.email}</td>
                  <td>{row.phone ?? "—"}</td>
                  <td>
                    <select
                      className="input max-w-44"
                      value={row.role}
                      disabled={busyId === row.id}
                      onChange={(event) => changeRole(row, event.target.value)}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
        Only administrators can see or change roles.
      </p>
    </div>
  );
}
