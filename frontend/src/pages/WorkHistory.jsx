import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, RefreshCw, History as HistoryIcon } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { formatDate } from "../lib/constants";
import {
  EmptyState,
  ErrorAlert,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../components/ui";

export default function WorkHistory() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await call(api, EP.workOrders.allHistory);
      setEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load the audit log"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) =>
      [
        entry.workOrderTitle,
        entry.changedBy,
        entry.note,
        entry.fromStatus,
        entry.toStatus,
        entry.workOrderId ? `#${entry.workOrderId}` : null,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [entries, search]);

  return (
    <div>
      <PageHeader
        title="Work history"
        subtitle="Every status change across all work orders, newest first."
        actions={
          <button type="button" onClick={load} className="btn-secondary">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />

      <div className="card mb-4 p-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            className="input pl-8"
            placeholder="Search by work order, user, status or note…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Loading audit log…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No history yet"
            description="History entries appear automatically when work orders are created or their status changes."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Work order</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Changed by</th>
                  <th>When</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <Link
                        to={`/work-orders/${entry.workOrderId}`}
                        className="font-semibold text-brand-600 hover:text-brand-700"
                      >
                        #{entry.workOrderId} · {entry.workOrderTitle ?? "Work order"}
                      </Link>
                    </td>
                    <td>
                      {entry.fromStatus ? (
                        <StatusBadge status={entry.fromStatus} />
                      ) : (
                        <span className="text-xs uppercase tracking-wide text-slate-400">
                          created
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={entry.toStatus} />
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">
                      {entry.changedBy ?? "system"}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-500">
                      {formatDate(entry.changedAt)}
                    </td>
                    <td className="max-w-[280px] text-xs text-slate-600">
                      {entry.note || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
        <HistoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
        {filtered.length} of {entries.length} entries
      </p>
    </div>
  );
}
