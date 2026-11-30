import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { useAuth } from "../context/AuthContext";
import {
  TRANSITIONS,
  TRANSITION_AUTHORITY,
  TRANSITION_LABEL,
  formatDate,
  isOverdue,
} from "../lib/constants";
import {
  EmptyState,
  ErrorAlert,
  Field,
  Modal,
  PriorityBadge,
  Spinner,
  StatusBadge,
  SuccessAlert,
} from "../components/ui";

export default function WorkOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();

  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [technicianId, setTechnicianId] = useState("");
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [orderRes, historyRes] = await Promise.all([
        call(api, EP.workOrders.get, { params: { id } }),
        call(api, EP.workOrders.history, { params: { id } }),
      ]);
      setOrder(orderRes.data);
      setHistory(Array.isArray(historyRes.data) ? historyRes.data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load this work order"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!can(["ASSIGN_WO", "VIEW_USER", "VIEW_WO"])) return;
    (async () => {
      try {
        const { data } = await call(api, EP.technicians.list);
        setTechnicians(Array.isArray(data) ? data : []);
      } catch {
        setTechnicians([]);
      }
    })();
  }, [can]);

  const openStatusModal = (target) => {
    setActionError("");
    setNote("");
    setTechnicianId(order?.technicianId ? String(order.technicianId) : "");
    setStatusTarget(target);
  };

  const openAssign = () => {
    setActionError("");
    setNote("");
    setTechnicianId(order?.technicianId ? String(order.technicianId) : "");
    setAssignOpen(true);
  };

  const submitStatus = async (event) => {
    event.preventDefault();
    if (!statusTarget) return;

    if (statusTarget === "ASSIGNED" && !technicianId) {
      setActionError("Select a technician to assign.");
      return;
    }

    setBusy(true);
    setActionError("");
    try {
      await call(api, EP.workOrders.status, {
        params: { id },
        body: {
          targetStatus: statusTarget,
          technicianId: technicianId ? Number(technicianId) : null,
          note: note.trim() || null,
        },
      });
      setStatusTarget(null);
      setNotice(`Status updated to ${statusTarget}.`);
      await load();
    } catch (err) {
      setActionError(errorMessage(err, "Unable to change the status"));
    } finally {
      setBusy(false);
    }
  };

  const submitAssign = async (event) => {
    event.preventDefault();
    if (!technicianId) {
      setActionError("Select a technician to assign.");
      return;
    }

    setBusy(true);
    setActionError("");
    try {
      await call(api, EP.workOrders.assign, {
        params: { id },
        body: {
          technicianId: Number(technicianId),
          note: note.trim() || null,
        },
      });
      setAssignOpen(false);
      setNotice("Technician assigned.");
      await load();
    } catch (err) {
      setActionError(errorMessage(err, "Unable to assign the technician"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this work order and its history?")) return;
    setBusy(true);
    setError("");
    try {
      await call(api, EP.workOrders.remove, { params: { id } });
      navigate("/work-orders", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to delete the work order"));
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading work order…" />;

  if (!order) {
    return (
      <div>
        <ErrorAlert message={error || "Work order not found"} />
        <Link to="/work-orders" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to work orders
        </Link>
      </div>
    );
  }

  const transitions = (TRANSITIONS[order.workStatus] ?? []).filter(
    (target) => can(TRANSITION_AUTHORITY[target])
  );

  return (
    <div>
      <Link
        to="/work-orders"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to work orders
      </Link>

      <ErrorAlert message={error} onDismiss={() => setError("")} />
      <SuccessAlert message={notice} onDismiss={() => setNotice("")} />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Work order #{order.id}
              </p>
              <h1 className="mt-0.5 text-xl font-bold text-slate-900">
                {order.title}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={order.priority} />
              <StatusBadge status={order.workStatus} />
            </div>
          </div>

          <p className="mt-3 whitespace-pre-line text-sm text-slate-600">
            {order.description || "No description provided."}
          </p>

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="label">Customer</dt>
              <dd className="text-sm text-slate-800">
                {order.customerContactPerson ?? "—"}
              </dd>
              <dd className="text-xs text-slate-500">{order.customerEmail ?? ""}</dd>
            </div>
            <div>
              <dt className="label">Site</dt>
              <dd className="text-sm text-slate-800">{order.siteName ?? "—"}</dd>
            </div>
            <div>
              <dt className="label">Technician</dt>
              <dd className="text-sm text-slate-800">
                {order.technicianName ?? (
                  <span className="text-slate-400">Unassigned</span>
                )}
              </dd>
              {order.technicianEmpCode ? (
                <dd className="text-xs text-slate-500">
                  Emp code {order.technicianEmpCode}
                </dd>
              ) : null}
            </div>
            <div>
              <dt className="label">SLA due</dt>
              <dd
                className={`text-sm ${
                  isOverdue(order) ? "font-semibold text-rose-600" : "text-slate-800"
                }`}
              >
                {formatDate(order.slaDueDate)}
                {isOverdue(order) ? " · overdue" : ""}
              </dd>
            </div>
            <div>
              <dt className="label">Created</dt>
              <dd className="text-sm text-slate-800">{formatDate(order.createdAt)}</dd>
            </div>
            <div>
              <dt className="label">Last updated</dt>
              <dd className="text-sm text-slate-800">{formatDate(order.updatedAt)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            {can(["ASSIGN_WO"]) &&
            !["CLOSED", "CANCELLED"].includes(order.workStatus) ? (
              <button type="button" onClick={openAssign} className="btn-secondary">
                {order.technicianId ? "Reassign technician" : "Assign technician"}
              </button>
            ) : null}

            {transitions
              .filter((target) => target !== "ASSIGNED")
              .map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => openStatusModal(target)}
                  className={
                    target === "CANCELLED" ? "btn-danger" : "btn-primary"
                  }
                >
                  {TRANSITION_LABEL[`${order.workStatus}>${target}`] ?? target}
                </button>
              ))}

            {transitions.includes("ASSIGNED") ? (
              <button
                type="button"
                onClick={openAssign}
                className="btn-primary"
              >
                {TRANSITION_LABEL[`${order.workStatus}>ASSIGNED`]}
              </button>
            ) : null}

            {can(["DELETE_WO"]) ? (
              <button
                type="button"
                onClick={remove}
                className="btn-danger ml-auto"
                disabled={busy}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </button>
            ) : null}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Audit timeline
          </h2>

          {history.length === 0 ? (
            <EmptyState title="No history recorded yet" />
          ) : (
            <ol className="mt-4 space-y-4">
              {history.map((entry, index) => (
                <li key={entry.id} className="relative pl-6">
                  <span className="absolute left-0 top-1 flex h-3 w-3 items-center justify-center rounded-full bg-brand-600 ring-4 ring-brand-100" />
                  {index < history.length - 1 ? (
                    <span className="absolute left-1.5 top-4 h-full w-px bg-slate-200" />
                  ) : null}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {entry.fromStatus ? (
                      <>
                        <StatusBadge status={entry.fromStatus} />
                        <span className="text-slate-400">→</span>
                      </>
                    ) : (
                      <span className="font-semibold uppercase tracking-wide text-slate-400">
                        created
                      </span>
                    )}
                    <StatusBadge status={entry.toStatus} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {entry.changedBy ?? "system"} · {formatDate(entry.changedAt)}
                  </p>
                  {entry.note ? (
                    <p className="mt-1 rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-600">
                      {entry.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(statusTarget)}
        title={`Change status to ${statusTarget ?? ""}`}
        onClose={() => setStatusTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setStatusTarget(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="status-form"
              className="btn-primary"
              disabled={busy}
            >
              {busy ? "Updating…" : "Confirm"}
            </button>
          </>
        }
      >
        <ErrorAlert message={actionError} onDismiss={() => setActionError("")} />
        <form id="status-form" onSubmit={submitStatus} className="space-y-4">
          {statusTarget === "ASSIGNED" ? (
            <Field label="Technician">
              <select
                required
                className="input"
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
              >
                <option value="">Select a technician…</option>
                {technicians.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.name}
                    {technician.avialable ? ` · ${technician.avialable}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}

          <Field label="Note (optional)">
            <textarea
              className="input min-h-20"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason or comment for this status change"
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={assignOpen}
        title="Assign technician"
        onClose={() => setAssignOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setAssignOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="assign-form"
              className="btn-primary"
              disabled={busy}
            >
              {busy ? "Assigning…" : "Assign"}
            </button>
          </>
        }
      >
        <ErrorAlert message={actionError} onDismiss={() => setActionError("")} />
        <form id="assign-form" onSubmit={submitAssign} className="space-y-4">
          <Field
            label="Technician"
            hint="Assigning moves the work order to ASSIGNED and records history."
          >
            <select
              required
              className="input"
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
            >
              <option value="">Select a technician…</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                  {technician.empCode ? ` (${technician.empCode})` : ""}
                  {technician.avialable ? ` · ${technician.avialable}` : ""}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Note (optional)">
            <textarea
              className="input min-h-20"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Dispatch instructions"
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
