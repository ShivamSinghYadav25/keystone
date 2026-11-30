import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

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
  siteName: "",
  lanNo: "",
  buildingName: "",
  buildingNo: "",
  floorNo: "",
  roomNo: "",
  cityName: "",
  stateName: "",
  landMark: "",
  countryName: "",
  zipCode: "",
};

export default function Sites() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState(params.get("customerId") ?? "");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const canWrite = can(["CREATE_SITE", "UPDATE_SITE"]);
  const canDelete = can(["DELETE_SITE"]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await call(api, EP.customers.list);
        const list = Array.isArray(data) ? data : [];
        setCustomers(list);
        if (!customerId && list.length > 0) {
          setCustomerId(String(list[0].id));
        }
      } catch (err) {
        setError(errorMessage(err, "Unable to load customers"));
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSites = useCallback(async (id) => {
    if (!id) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await call(api, EP.sites.byCustomer, {
        params: { customerId: id },
      });
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, "Unable to load sites for this customer"));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (customerId) {
      setParams({ customerId }, { replace: true });
      loadSites(customerId);
    } else {
      setRows([]);
      setLoading(false);
    }
  }, [customerId, loadSites, setParams]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormError("");
    setOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      siteName: row.siteName ?? "",
      lanNo: row.lanNo ?? "",
      buildingName: row.buildingName ?? "",
      buildingNo: row.buildingNo ?? "",
      floorNo: row.floorNo ?? "",
      roomNo: row.roomNo ?? "",
      cityName: row.cityName ?? "",
      stateName: row.stateName ?? "",
      landMark: row.landMark ?? "",
      countryName: row.countryName ?? "",
      zipCode: row.zipCode ?? "",
    });
    setFormError("");
    setOpen(true);
  };

  const change = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const body = { ...form, customerId: Number(customerId) };
      if (editing) {
        await call(api, EP.sites.update, {
          params: { id: editing.id },
          body,
        });
        setNotice("Site updated.");
      } else {
        await call(api, EP.sites.create, { body });
        setNotice("Site created.");
      }
      setOpen(false);
      await loadSites(customerId);
    } catch (err) {
      setFormError(errorMessage(err, "Unable to save the site"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete site ${row.siteName}?`)) return;
    try {
      await call(api, EP.sites.remove, { params: { id: row.id } });
      setNotice("Site deleted.");
      await loadSites(customerId);
    } catch (err) {
      setError(errorMessage(err, "Unable to delete the site"));
    }
  };

  const customer = customers.find((c) => String(c.id) === String(customerId));

  return (
    <div>
      <PageHeader
        title="Sites"
        subtitle="Service locations per customer account."
        actions={
          <>
            <button
              type="button"
              onClick={() => loadSites(customerId)}
              className="btn-secondary"
            >
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            {canWrite ? (
              <button
                type="button"
                onClick={openCreate}
                className="btn-primary"
                disabled={!customerId}
              >
                <Plus className="h-4 w-4" /> New site
              </button>
            ) : null}
          </>
        }
      />

      <ErrorAlert message={error} onDismiss={() => setError("")} />
      <SuccessAlert message={notice} onDismiss={() => setNotice("")} />

      <div className="mb-4 max-w-sm">
        <Field label="Customer">
          <select
            className="input"
            value={customerId}
            onChange={(event) => setCustomerId(event.target.value)}
          >
            <option value="">Select a customer…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.contactPerson ? `${c.contactPerson} · ` : ""}
                {c.customerEmail}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {loading ? (
        <Spinner label="Loading sites…" />
      ) : !customerId ? (
        <EmptyState
          title="Select a customer"
          description="Sites belong to a customer account."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No sites yet"
          description={`Add the first site for ${customer?.customerEmail ?? "this customer"}.`}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Site</th>
                <th>Building</th>
                <th>Floor / room</th>
                <th>City</th>
                <th>State</th>
                <th>Zip</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold text-slate-900">
                    {row.siteName ?? "—"}
                    {row.lanNo ? (
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        LAN {row.lanNo}
                      </span>
                    ) : null}
                  </td>
                  <td>
                    {[row.buildingName, row.buildingNo].filter(Boolean).join(" ") ||
                      "—"}
                  </td>
                  <td>
                    {[row.floorNo, row.roomNo].filter(Boolean).join(" / ") || "—"}
                  </td>
                  <td>{row.cityName ?? "—"}</td>
                  <td>{row.stateName ?? "—"}</td>
                  <td>{row.zipCode ?? "—"}</td>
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
        title={editing ? "Edit site" : "New site"}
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
              form="site-form"
              className="btn-primary"
              disabled={busy}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        <ErrorAlert message={formError} onDismiss={() => setFormError("")} />
        <form id="site-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Site name" className="sm:col-span-2">
            <input
              required
              className="input"
              value={form.siteName}
              onChange={change("siteName")}
              placeholder="Head office"
            />
          </Field>
          <Field label="LAN no">
            <input className="input" value={form.lanNo} onChange={change("lanNo")} />
          </Field>
          <Field label="Building name">
            <input
              className="input"
              value={form.buildingName}
              onChange={change("buildingName")}
            />
          </Field>
          <Field label="Building no">
            <input
              className="input"
              value={form.buildingNo}
              onChange={change("buildingNo")}
            />
          </Field>
          <Field label="Floor no">
            <input
              className="input"
              value={form.floorNo}
              onChange={change("floorNo")}
            />
          </Field>
          <Field label="Room no">
            <input className="input" value={form.roomNo} onChange={change("roomNo")} />
          </Field>
          <Field label="City">
            <input
              className="input"
              value={form.cityName}
              onChange={change("cityName")}
            />
          </Field>
          <Field label="State">
            <input
              className="input"
              value={form.stateName}
              onChange={change("stateName")}
            />
          </Field>
          <Field label="Landmark">
            <input
              className="input"
              value={form.landMark}
              onChange={change("landMark")}
            />
          </Field>
          <Field label="Country">
            <input
              className="input"
              value={form.countryName}
              onChange={change("countryName")}
            />
          </Field>
          <Field label="Zip code">
            <input
              className="input"
              value={form.zipCode}
              onChange={change("zipCode")}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
