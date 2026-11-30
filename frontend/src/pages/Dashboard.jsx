import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  RefreshCw,
  Users,
  Wrench,
} from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { STATUS_LABEL, WORK_STATUSES, formatDate } from "../lib/constants";
import {
  EmptyState,
  ErrorAlert,
  PageHeader,
  Spinner,
  StatCard,
  StatusBadge,
} from "../components/ui";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, historyRes] = await Promise.allSettled([
        call(api, EP.workOrders.stats),
        call(api, EP.workOrders.allHistory),
      ]);

      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value.data ?? null);
      } else {
        setError(
          errorMessage(statsRes.reason, "Unable to load dashboard statistics")
        );
      }

      if (historyRes.status === "fulfilled") {
        const rows = Array.isArray(historyRes.value.data)
          ? historyRes.value.data
          : [];
        setActivity(rows.slice(0, 8));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = stats?.statusCounts ?? {};
  const maxCount = Math.max(1, ...WORK_STATUSES.map((s) => Number(counts[s] ?? 0)));

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Live service desk overview across work orders, customers and technicians."
        actions={
          <button type="button" onClick={load} className="btn-secondary">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />

      {loading ? (
        <Spinner label="Loading dashboard…" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Total work orders"
              value={stats?.totalWorkOrders ?? 0}
              icon={ClipboardList}
              tone="brand"
            />
            <StatCard
              label="New / unassigned"
              value={stats?.newUnassigned ?? 0}
              icon={Clock}
              tone="violet"
            />
            <StatCard
              label="In progress"
              value={stats?.inProgress ?? 0}
              icon={Wrench}
              tone="amber"
            />
            <StatCard
              label="Completed"
              value={stats?.completed ?? 0}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Overdue SLAs"
              value={stats?.overdueSla ?? 0}
              icon={AlertTriangle}
              tone="rose"
            />
            <StatCard
              label="Available technicians"
              value={stats?.availableTechnicians ?? 0}
              icon={Users}
              tone="slate"
              hint={`${stats?.totalCustomers ?? 0} customers · ${
                stats?.totalSites ?? 0
              } sites`}
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-5">
            <section className="card p-4 lg:col-span-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                Status distribution
              </h2>
              <ul className="mt-3 space-y-2.5">
                {WORK_STATUSES.map((status) => {
                  const value = Number(counts[status] ?? 0);
                  const width = Math.round((value / maxCount) * 100);
                  return (
                    <li key={status}>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>{STATUS_LABEL[status]}</span>
                        <span>{value}</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="card lg:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Recent activity
                </h2>
                <Link
                  to="/work-history"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  View all
                </Link>
              </div>

              {activity.length === 0 ? (
                <EmptyState
                  title="No activity yet"
                  description="Create a work order to start the audit trail."
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {activity.map((entry) => (
                    <li key={entry.id} className="px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/work-orders/${entry.workOrderId}`}
                          className="text-sm font-semibold text-slate-900 hover:text-brand-600"
                        >
                          #{entry.workOrderId} · {entry.workOrderTitle}
                        </Link>
                        <StatusBadge status={entry.toStatus} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {entry.changedBy ?? "system"} · {formatDate(entry.changedAt)}
                        {entry.note ? ` · ${entry.note}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link
              to="/customers"
              className="card flex items-center gap-3 p-4 transition hover:border-brand-300"
            >
              <span className="rounded-lg bg-brand-50 p-2 text-brand-700">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {stats?.totalCustomers ?? 0} customers
                </p>
                <p className="text-xs text-slate-500">Manage customer accounts</p>
              </div>
            </Link>
            <Link
              to="/sites"
              className="card flex items-center gap-3 p-4 transition hover:border-brand-300"
            >
              <span className="rounded-lg bg-brand-50 p-2 text-brand-700">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {stats?.totalSites ?? 0} sites
                </p>
                <p className="text-xs text-slate-500">Manage customer sites</p>
              </div>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
