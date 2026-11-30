import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { useAuth } from "../context/AuthContext";
import { AVAILABILITY } from "../lib/constants";
import {
  AvailabilityBadge,
  EmptyState,
  ErrorAlert,
  Field,
  Modal,
  PageHeader,
  Spinner,
  SuccessAlert,
} from "../components/ui";

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  specialization: "",
  empCode: "",
  avialable: "AVIALABLE",
  city: "",
  state: "",
  zipCode: "",
  active: true,
};

export default function Technicians() {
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

  const canWrite = can(["CREATE_USER", "UPDATE_USER"]);
  const canDelete = can(["DELETE_USER"]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await call(api, EP.technicians.list);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load technicians"));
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
      [row.name, row.email, row.empCode, row.specialization, row.city]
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
      name: row.name ?? "",
      email: row.email ?? "",
      phone: row.phone ?? "",
      specialization: row.specialization ?? "",
      empCode: row.empCode ?? "",
      avialable: row.avialable ?? "AVIALABLE",
      city: row.city ?? "",
      state: row.state ?? "",
      zipCode: row.zipCode ?? "",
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
        await call(api, EP.technicians.update, {
          params: { id: editing.id },
          body: form,
        });
        setNotice("Technician updated.");
      } else {
        await call(api, EP.technicians.create, { body: form });
        setNotice("Technician created.");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(errorMessage(err, "Unable to save the technician"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete technician ${row.name}?`)) return;
    try {
      await call(api, EP.technicians.remove, { params: { id: row.id } });
      setNotice("Technician deleted.");
      await load();
    } catch (err) {
      setError(errorMessage(err, "Unable to delete the technician"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Technicians"
        subtitle="Field engineers, availability and workload."
        actions={
          <>
            <button type="button" onClick={load} className="btn-secondary">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            {canWrite ? (
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus className="h-4 w-4" /> New technician
              </button>
            ) : null}
          </>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />
      <SuccessAlert message={notice} onDismiss={() => setNotice("")} />

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          className="input pl-9"
          placeholder="Search technicians…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <Spinner label="Loading technicians…" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No technicians found"
          description="Add field engineers so work orders can be assigned."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Emp code</th>
                <th>Specialization</th>
                <th>Location</th>
                <th>Contact</th>
                <th>Availability</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold text-slate-900">{row.name ?? "—"}</td>
                  <td>{row.empCode ?? "—"}</td>
                  <td>{row.specialization ?? "—"}</td>
                  <td>
                    {[row.city, row.state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="text-xs">
                    <div>{row.email ?? "—"}</div>
                    <div className="text-slate-400">{row.phone ?? ""}</div>
                  </td>
                  <td>
                    <AvailabilityBadge status={row.avialable} />
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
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
        title={editing ? "Edit technician" : "New technician"}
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
              form="technician-form"
              className="btn-primary"
              disabled={busy}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        <ErrorAlert message={formError} onDismiss={() => setFormError("")} />
        <form
          id="technician-form"
          onSubmit={submit}
          className="grid gap-3 sm:grid-cols-2"
        >
          <Field label="Name" className="sm:col-span-2">
            <input
              required
              className="input"
              value={form.name}
              onChange={change("name")}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={change("email")}
            />
          </Field>
          <Field label="Phone">
            <input className="input" value={form.phone} onChange={change("phone")} />
          </Field>
          <Field label="Employee code">
            <input
              className="input"
              value={form.empCode}
              onChange={change("empCode")}
              placeholder="EMP-001"
            />
          </Field>
          <Field label="Specialization">
            <input
              className="input"
              value={form.specialization}
              onChange={change("specialization")}
              placeholder="HVAC, electrical…"
            />
          </Field>
          <Field label="Availability">
            <select
              className="input"
              value={form.avialable}
              onChange={change("avialable")}
            >
              {AVAILABILITY.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </Field>
          <Field label="City">
            <input className="input" value={form.city} onChange={change("city")} />
          </Field>
          <Field label="State">
            <input className="input" value={form.state} onChange={change("state")} />
          </Field>
          <Field label="Zip code">
            <input
              className="input"
              value={form.zipCode}
              onChange={change("zipCode")}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={Boolean(form.active)}
              onChange={change("active")}
              className="h-4 w-4 rounded border-slate-300"
            />
            Active technician
          </label>
        </form>
      </Modal>
    </div>
  );
}
