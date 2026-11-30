import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { useAuth } from "../context/AuthContext";
import {
  EmptyState,
  ErrorAlert,
  Field,
  Modal,
  PageHeader,
  Spinner,
  SuccessAlert,
} from "../components/ui";

const EMPTY = {
  customerEmail: "",
  customerPhone: "",
  contactPerson: "",
  address: "",
  active: true,
};

export default function Customers() {
  const { can } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const canWrite = can(["CREATE_CUSTOMER", "UPDATE_CUSTOMER"]);
  const canDelete = can(["DELETE_CUSTOMER"]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await call(api, EP.customers.list);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load customers"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) =>
      [row.contactPerson, row.customerEmail, row.customerPhone, row.address]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [rows, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormError("");
    setOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      customerEmail: row.customerEmail ?? "",
      customerPhone: row.customerPhone ?? "",
      contactPerson: row.contactPerson ?? "",
      address: row.address ?? "",
      active: row.active ?? true,
    });
    setFormError("");
    setOpen(true);
  };

  const change = (field) => (event) => {
    const value =
      event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      if (editing) {
        await call(api, EP.customers.update, {
          params: { id: editing.id },
          body: form,
        });
        setNotice("Customer updated.");
      } else {
        await call(api, EP.customers.create, { body: form });
        setNotice("Customer created.");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(errorMessage(err, "Unable to save the customer"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete customer ${row.customerEmail}?`)) return;
    setError("");
    try {
      await call(api, EP.customers.remove, { params: { id: row.id } });
      setNotice("Customer deleted.");
      await load();
    } catch (err) {
      setError(errorMessage(err, "Unable to delete the customer"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Accounts that raise service requests."
        actions={
          <>
            <button type="button" onClick={load} className="btn-secondary">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            {canWrite ? (
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus className="h-4 w-4" /> New customer
              </button>
            ) : null}
          </>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />
      <SuccessAlert message={notice} onDismiss={() => setNotice("")} />

      <div className="mb-4 relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          className="input pl-9"
          placeholder="Search customers…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <Spinner label="Loading customers…" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Create a customer account to start raising work orders."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Contact</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold text-slate-900">
                    {row.contactPerson ?? "—"}
                  </td>
                  <td>{row.customerEmail ?? "—"}</td>
                  <td>{row.customerPhone ?? "—"}</td>
                  <td className="max-w-64 truncate">{row.address ?? "—"}</td>
                  <td>
                    <span
                      className={`badge ${
                        row.active
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }`}
                    >
                      {row.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/sites?customerId=${row.id}`}
                        className="btn-ghost"
                        title="Manage sites"
                      >
                        <MapPin className="h-4 w-4" />
                        Sites
                      </Link>
                      {canWrite ? (
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="btn-ghost"
                        >
                          <Pencil className="h-4 w-4" /> Edit
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => remove(row)}
                          className="btn-ghost text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title={editing ? "Edit customer" : "New customer"}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="customer-form"
              className="btn-primary"
              disabled={busy}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        <ErrorAlert message={formError} onDismiss={() => setFormError("")} />
        <form id="customer-form" onSubmit={submit} className="space-y-3">
          <Field label="Contact person">
            <input
              className="input"
              value={form.contactPerson}
              onChange={change("contactPerson")}
              placeholder="Jane Doe"
            />
          </Field>
          <Field label="Email" hint="Customers sign in with this email address.">
            <input
              type="email"
              required
              className="input"
              value={form.customerEmail}
              onChange={change("customerEmail")}
              placeholder="customer@company.com"
            />
          </Field>
          <Field label="Phone">
            <input
              className="input"
              value={form.customerPhone}
              onChange={change("customerPhone")}
              placeholder="+1 555 0100"
            />
          </Field>
          <Field label="Address">
            <textarea
              className="input min-h-20"
              value={form.address}
              onChange={change("address")}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.active)}
              onChange={change("active")}
              className="h-4 w-4 rounded border-slate-300"
            />
            Active customer
          </label>
        </form>
      </Modal>
    </div>
  );
}
