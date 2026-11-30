import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, RefreshCw } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { useAuth } from "../context/AuthContext";
import {
  PRIORITIES,
  STATUS_LABEL,
  WORK_STATUSES,
  formatDate,
  isOverdue,
  toDateTimeLocal,
} from "../lib/constants";
import {
  EmptyState,
  ErrorAlert,
  Field,
  Modal,
  PageHeader,
  PriorityBadge,
  Spinner,
  StatusBadge,
  SuccessAlert,
} from "../components/ui";

const EMPTY_FORM = {
  title: "",
  description: "",
  priority: "MEDIUM",
  customerId: "",
  siteId: "",
  technicianId: "",
  slaDueDate: "",
};

export default function WorkOrders() {
  const { role, can } = useAuth();
  const navigate = useNavigate();
  const isCustomer = role === "CUSTOMER";

  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [sites, setSites] = useState([]);
  const [myCustomer, setMyCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (tab !== "ALL") params.status = tab;
      if (priority) params.priority = priority;
      const { data } = await call(api, EP.workOrders.list, { params });
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load work orders"));
    } finally {
      setLoading(false);
    }
  }, [tab, priority]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        if (isCustomer) {
          const { data } = await call(api, EP.workOrders.myCustomer);
          if (active) setMyCustomer(data);
          return;
        }
        if (can(["VIEW_CUSTOMER"])) {
          const { data } = await call(api, EP.customers.list);
          if (active) setCustomers(Array.isArray(data) ? data : []);
        }
        if (can(["VIEW_USER", "ASSIGN_WO", "VIEW_WO"])) {
          const { data } = await call(api, EP.technicians.list);
          if (active) setTechnicians(Array.isArray(data) ? data : []);
        }
      } catch {
        // Reference data is best-effort; the table still works without it.
      }
    })();

    return () => {
      active = false;
    };
  }, [isCustomer, can]);

  const loadSites = useCallback(async (customerId) => {
    if (!customerId) {
      setSites([]);
      return;
    }
    try {
      const { data } = await call(api, EP.sites.byCustomer, {
        params: { customerId },
      });
      setSites(Array.isArray(data) ? data : []);
    } catch {
      setSites([]);
    }
  }, []);

  useEffect(() => {
    if (isCustomer && myCustomer?.id) {
      loadSites(myCustomer.id);
    }
  }, [isCustomer, myCustomer, loadSites]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) =>
      [
        order.title,
        order.description,
        order.customerContactPerson,
        order.customerEmail,
        order.siteName,
        order.technicianName,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [orders, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      customerId: isCustomer && myCustomer?.id ? String(myCustomer.id) : "",
    });
    setFormError("");
    setSites([]);
    if (isCustomer && myCustomer?.id) loadSites(myCustomer.id);
    setModalOpen(true);
  };

  const openEdit = (order) => {
    setEditing(order);
    setForm({
      title: order.title ?? "",
      description: order.description ?? "",
      priority: order.priority ?? "MEDIUM",
      customerId: order.customerId ? String(order.customerId) : "",
      siteId: order.siteId ? String(order.siteId) : "",
      technicianId: order.technicianId ? String(order.technicianId) : "",
      slaDueDate: toDateTimeLocal(order.slaDueDate),
    });
    setFormError("");
    if (order.customerId) loadSites(order.customerId);
    setModalOpen(true);
  };

  const setField = (key) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "customerId") next.siteId = "";
      return next;
    });
    if (key === "customerId") loadSites(value);
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.customerId) {
      setFormError("Select a customer.");
      return;
    }
    if (!form.siteId) {
      setFormError("Select a site for this customer.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      customerId: Number(form.customerId),
      siteId: Number(form.siteId),
      technicianId: form.technicianId ? Number(form.technicianId) : null,
      slaDueDate: form.slaDueDate ? new Date(form.slaDueDate).toISOString() : null,
    };

    setSaving(true);
    try {
      if (editing) {
        await call(api, EP.workOrders.update, {
          params: { id: editing.id },
          body: payload,
        });
        setNotice("Work order updated.");
      } else {
        await call(api, EP.workOrders.create, { body: payload });
        setNotice(
          isCustomer ? "Service request submitted." : "Work order created."
        );
      }
      setModalOpen(false);
      await loadOrders();
    } catch (err) {
      setFormError(errorMessage(err, "Unable to save the work order"));
    } finally {
      setSaving(false);
    }
  };

  const canCreate = can(["CREATE_WO", "REQUEST_RAISE"]);
  const canEdit = can(["UPDATE_WO"]);

  return (
    <div>
      <PageHeader
        title={isCustomer ? "My service requests" : "Work orders"}
        subtitle={
          isCustomer
            ? "Track the requests raised for your sites."
            : "Create, assign and progress work orders across all customers."
        }
        actions={
          <>
            <button type="button" onClick={loadOrders} className="btn-secondary">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </button>
            {canCreate ? (
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {isCustomer ? "Raise service request" : "New work order"}
              </button>
            ) : null}
          </>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />
      <SuccessAlert message={notice} onDismiss={() => setNotice("")} />

      <div className="card mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              className="input pl-8"
              placeholder="Search title, customer, site or technician…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input w-auto"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
          {["ALL", ...WORK_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setTab(status)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                tab === status
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status === "ALL" ? "All" : STATUS_LABEL[status]}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Loading work orders…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No work orders found"
            description={
              isCustomer
                ? "Raise a service request to get started."
                : "Adjust the filters or create a new work order."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Customer</th>
                  <th>Site</th>
                  <th>Technician</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA due</th>
                  <th>Created</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td className="max-w-[240px]">
                      <Link
                        to={`/work-orders/${order.id}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        #{order.id} · {order.title}
                      </Link>
                    </td>
                    <td className="max-w-[180px]">
                      <p className="truncate">
                        {order.customerContactPerson ?? "—"}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {order.customerEmail ?? ""}
                      </p>
                    </td>
                    <td className="max-w-[160px] truncate">
                      {order.siteName ?? "—"}
                    </td>
                    <td className="max-w-[160px] truncate">
                      {order.technicianName ?? (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <PriorityBadge priority={order.priority} />
                    </td>
                    <td>
                      <StatusBadge status={order.workStatus} />
                    </td>
                    <td
                      className={
                        isOverdue(order)
                          ? "whitespace-nowrap font-semibold text-rose-600"
                          : "whitespace-nowrap"
                      }
                    >
                      {formatDate(order.slaDueDate)}
                      {isOverdue(order) ? (
                        <span className="ml-1 text-[10px] uppercase">overdue</span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-500">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => navigate(`/work-orders/${order.id}`)}
                      >
                        Open
                      </button>
                      {canEdit ? (
                        <button
                          type="button"
                          className="btn-secondary btn-sm ml-1"
                          onClick={() => openEdit(order)}
                        >
                          Edit
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        wide
        title={
          editing
            ? `Edit work order #${editing.id}`
            : isCustomer
              ? "Raise service request"
              : "New work order"
        }
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="work-order-form"
              className="btn-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create"}
            </button>
          </>
        }
      >
        <ErrorAlert message={formError} onDismiss={() => setFormError("")} />

        <form id="work-order-form" onSubmit={submit} className="space-y-4">
          <Field label="Title">
            <input
              required
              className="input"
              value={form.title}
              onChange={setField("title")}
              placeholder="Leaking AC unit in server room"
            />
          </Field>

          <Field label="Description">
            <textarea
              className="input min-h-24"
              value={form.description}
              onChange={setField("description")}
              placeholder="Describe the issue and any access instructions"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Priority">
              <select
                className="input"
                value={form.priority}
                onChange={setField("priority")}
              >
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="SLA due date">
              <input
                type="datetime-local"
                className="input"
                value={form.slaDueDate}
                onChange={setField("slaDueDate")}
              />
            </Field>
          </div>

          {isCustomer ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer">
                <input
                  className="input"
                  value={
                    myCustomer?.contactPerson ??
                    myCustomer?.customerEmail ??
                    "Your customer profile"
                  }
                  disabled
                />
              </Field>
              <Field label="Site">
                <select
                  required
                  className="input"
                  value={form.siteId}
                  onChange={setField("siteId")}
                >
                  <option value="">Select a site…</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.siteName}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer">
                <select
                  required
                  className="input"
                  value={form.customerId}
                  onChange={setField("customerId")}
                >
                  <option value="">Select a customer…</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.contactPerson || customer.customerEmail}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Site"
                hint={
                  form.customerId
                    ? undefined
                    : "Select a customer to load its sites"
                }
              >
                <select
                  required
                  className="input"
                  value={form.siteId}
                  onChange={setField("siteId")}
                  disabled={!form.customerId}
                >
                  <option value="">Select a site…</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.siteName}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}

          {!isCustomer ? (
            <Field
              label="Technician (optional)"
              hint="Supplying a technician creates the work order directly in ASSIGNED status."
            >
              <select
                className="input"
                value={form.technicianId}
                onChange={setField("technicianId")}
              >
                <option value="">Unassigned</option>
                {technicians.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.name}
                    {technician.empCode ? ` (${technician.empCode})` : ""}
                    {technician.avialable ? ` · ${technician.avialable}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </form>
      </Modal>
    </div>
  );
}
