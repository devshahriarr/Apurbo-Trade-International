"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Archive, Check, Pencil, Plus, Search, X } from "lucide-react";
import { PartyType, ProjectStatus, ProjectType } from "@prisma/client";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { useAdminBusiness } from "./AdminBusinessContext";
import {
  formatDate,
  formatEnumLabel,
  formatMoney,
  type AdminParty,
  type AdminProduct,
  type AdminProject,
} from "./types";

const styles = { ...shellStyles, ...contentStyles };

type MasterResource = "parties" | "projects" | "products";

interface MasterDataPanelProps {
  section: MasterResource;
  title: string;
  description: string;
  createLabel: string;
}

export default function MasterDataPanel({
  section,
  title,
  description,
  createLabel,
}: MasterDataPanelProps) {
  const { id: businessId, name: businessName } = useAdminBusiness();
  const [rows, setRows] = useState<Array<AdminParty | AdminProject | AdminProduct>>([]);
  const [parties, setParties] = useState<AdminParty[]>([]);
  const [search, setSearch] = useState("");
  const [subFilter, setSubFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const fetchRows = useCallback(async () => {
    if (!businessId) return;
    try {
      const q = new URLSearchParams({ businessId, q: search });
      const res = await fetch(`/api/v1/${section}?${q.toString()}`);
      const data = res.ok ? await res.json() : [];
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [businessId, section, search]);

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    const q = new URLSearchParams({ businessId, q: search });
    fetch(`/api/v1/${section}?${q.toString()}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setRows(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setRows([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessId, section, search]);

  useEffect(() => {
    if (section !== "projects" || !businessId) return;
    fetch(`/api/v1/parties?businessId=${businessId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setParties(Array.isArray(data) ? data : []))
      .catch(() => setParties([]));
  }, [section, businessId]);

  const filteredRows = useMemo(() => {
    if (!subFilter) return rows;
    if (section === "parties") {
      return (rows as AdminParty[]).filter((r) => r.partyType === subFilter);
    }
    if (section === "projects") {
      return (rows as AdminProject[]).filter((r) => r.projectType === subFilter);
    }
    return (rows as AdminProduct[]).filter((r) =>
      subFilter === "ACTIVE" ? r.isActive : !r.isActive
    );
  }, [rows, subFilter, section]);

  function openCreate() {
    setEditingId(null);
    setError("");
    if (section === "parties") {
      setForm({ partyType: PartyType.CUSTOMER, isActive: true });
    } else if (section === "projects") {
      setForm({ projectType: ProjectType.LOCAL, status: ProjectStatus.ACTIVE });
    } else {
      setForm({ isActive: true });
    }
    setModalOpen(true);
  }

  function openEdit(row: AdminParty | AdminProject | AdminProduct) {
    setEditingId(row.id);
    setError("");
    if (section === "parties") {
      const p = row as AdminParty;
      setForm({
        name: p.name,
        companyName: p.companyName ?? "",
        partyType: p.partyType,
        contactPerson: p.contactPerson ?? "",
        phone: p.phone ?? "",
        email: p.email ?? "",
        address: p.address ?? "",
        taxId: p.taxId ?? "",
        notes: p.notes ?? "",
        isActive: p.isActive,
      });
    } else if (section === "projects") {
      const pr = row as AdminProject;
      setForm({
        name: pr.name,
        projectType: pr.projectType,
        partyId: pr.partyId ?? "",
        tenderNumber: pr.tenderNumber ?? "",
        tenderId: pr.tenderId ?? "",
        workOrderNumber: pr.workOrderNumber ?? "",
        department: pr.department ?? "",
        location: pr.location ?? "",
        description: pr.description ?? "",
        startDate: pr.startDate ? pr.startDate.slice(0, 10) : "",
        endDate: pr.endDate ? pr.endDate.slice(0, 10) : "",
        status: pr.status,
      });
    } else {
      const pd = row as AdminProduct;
      setForm({
        name: pd.name,
        sku: pd.sku ?? "",
        unit: pd.unit ?? "",
        defaultRate: pd.defaultRate != null ? String(pd.defaultRate) : "",
        description: pd.description ?? "",
        isActive: pd.isActive,
      });
    }
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!businessId) return;
    setBusy(true);
    setError("");

    const payload: Record<string, unknown> = { ...form };
    if (!editingId) payload.businessId = businessId;

    if (section === "products") {
      payload.defaultRate =
        form.defaultRate === "" || form.defaultRate == null
          ? null
          : Number(form.defaultRate);
    }
    if (section === "projects") {
      payload.partyId = form.partyId ? String(form.partyId) : null;
      payload.startDate = form.startDate ? String(form.startDate) : null;
      payload.endDate = form.endDate ? String(form.endDate) : null;
    }

    const url = editingId
      ? `/api/v1/${section}/${editingId}`
      : `/api/v1/${section}`;
    const res = await fetch(url, {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      setError(result.error ?? "Unable to save record. Check required fields.");
      return;
    }

    setModalOpen(false);
    setEditingId(null);
    setToast(editingId ? "Record updated successfully." : "Record created successfully.");
    void fetchRows();
  }

  async function handleDeactivate(id: string) {
    const label =
      section === "projects"
        ? "Mark this project as cancelled?"
        : `Deactivate this ${section.slice(0, -1)}?`;
    if (!window.confirm(label)) return;

    const res = await fetch(`/api/v1/${section}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setToast(data.error ?? "Unable to update status.");
      return;
    }
    setToast(
      section === "projects" ? "Project marked cancelled." : "Record deactivated."
    );
    void fetchRows();
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>{businessName.toUpperCase()}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <button className={styles.primaryButton} onClick={openCreate}>
          <Plus size={16} />
          {createLabel}
        </button>
      </div>

      <div className={styles.filterBar}>
        {section === "parties" && (
          <select value={subFilter} onChange={(e) => setSubFilter(e.target.value)}>
            <option value="">All party types</option>
            <option value="CUSTOMER">Customer</option>
            <option value="SUPPLIER">Supplier</option>
            <option value="CONTRACTOR">Contractor</option>
            <option value="BOTH">Both</option>
            <option value="OTHER">Other</option>
          </select>
        )}
        {section === "projects" && (
          <select value={subFilter} onChange={(e) => setSubFilter(e.target.value)}>
            <option value="">All project categories</option>
            <option value="TENDER">Government Tender</option>
            <option value="LOCAL">Local Project</option>
          </select>
        )}
        {section === "products" && (
          <select value={subFilter} onChange={(e) => setSubFilter(e.target.value)}>
            <option value="">All catalog items</option>
            <option value="ACTIVE">Active only</option>
            <option value="INACTIVE">Inactive only</option>
          </select>
        )}
        <span className={styles.filterCount}>
          {filteredRows.length} {filteredRows.length === 1 ? "record" : "records"}
        </span>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h2>{title} directory</h2>
            <p>Scoped to {businessName}</p>
          </div>
          <label className={styles.tableSearch}>
            <Search size={15} />
            <input
              placeholder={`Search ${section}…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        {loading && !rows.length ? (
          <div className={styles.empty}>Loading {section}…</div>
        ) : !filteredRows.length ? (
          <div className={styles.empty}>
            <p>No {section} found matching your criteria. Add one to get started.</p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                {section === "parties" && (
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Contact</th>
                    <th>Tax ID</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                )}
                {section === "projects" && (
                  <tr>
                    <th>Project Name</th>
                    <th>Category</th>
                    <th>Tender / Work Order</th>
                    <th>Client / Authority</th>
                    <th>Timeline</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                )}
                {section === "products" && (
                  <tr>
                    <th>Product / Item</th>
                    <th>SKU</th>
                    <th>Unit</th>
                    <th>Default Rate</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {section === "parties" &&
                  (filteredRows as AdminParty[]).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        {(p.companyName || p.address) && (
                          <small className={styles.subCell}>
                            {p.companyName || p.address}
                          </small>
                        )}
                      </td>
                      <td>
                        <span className={styles.pill}>
                          {formatEnumLabel(p.partyType)}
                        </span>
                      </td>
                      <td>
                        <span>{p.phone || "—"}</span>
                        {p.email && <small className={styles.subCell}>{p.email}</small>}
                      </td>
                      <td>{p.taxId || "—"}</td>
                      <td>
                        <span
                          className={`${styles.status} ${p.isActive ? styles.issued : styles.cancelled}`}
                        >
                          {p.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className={styles.rowActions}>
                        <button
                          onClick={() => openEdit(p)}
                          title="Edit party"
                          aria-label="Edit party"
                        >
                          <Pencil size={14} />
                        </button>
                        {p.isActive && (
                          <button
                            onClick={() => void handleDeactivate(p.id)}
                            title="Deactivate party"
                            aria-label="Deactivate party"
                          >
                            <Archive size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                {section === "projects" &&
                  (filteredRows as AdminProject[]).map((pr) => (
                    <tr key={pr.id}>
                      <td>
                        <strong>{pr.name}</strong>
                        {pr.location && (
                          <small className={styles.subCell}>{pr.location}</small>
                        )}
                      </td>
                      <td>
                        <span className={styles.pill}>
                          {pr.projectType === "TENDER"
                            ? "Govt. Tender"
                            : "Local Project"}
                        </span>
                      </td>
                      <td>
                        <span>{pr.tenderNumber || pr.workOrderNumber || "—"}</span>
                        {pr.department && (
                          <small className={styles.subCell}>{pr.department}</small>
                        )}
                      </td>
                      <td>{pr.party?.name ?? "—"}</td>
                      <td>
                        <span>
                          {pr.startDate ? formatDate(pr.startDate) : "—"}
                        </span>
                        {pr.endDate && (
                          <small className={styles.subCell}>
                            to {formatDate(pr.endDate)}
                          </small>
                        )}
                      </td>
                      <td>
                        <span
                          className={`${styles.status} ${
                            pr.status === "ACTIVE" || pr.status === "COMPLETED"
                              ? styles.issued
                              : pr.status === "CANCELLED"
                                ? styles.cancelled
                                : styles.draft
                          }`}
                        >
                          {formatEnumLabel(pr.status)}
                        </span>
                      </td>
                      <td className={styles.rowActions}>
                        <button
                          onClick={() => openEdit(pr)}
                          title="Edit project"
                          aria-label="Edit project"
                        >
                          <Pencil size={14} />
                        </button>
                        {pr.status !== "CANCELLED" && (
                          <button
                            onClick={() => void handleDeactivate(pr.id)}
                            title="Cancel project"
                            aria-label="Cancel project"
                          >
                            <Archive size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                {section === "products" &&
                  (filteredRows as AdminProduct[]).map((pd) => (
                    <tr key={pd.id}>
                      <td>
                        <strong>{pd.name}</strong>
                        {pd.description && (
                          <small className={styles.subCell}>{pd.description}</small>
                        )}
                      </td>
                      <td>{pd.sku || "—"}</td>
                      <td>{pd.unit || "—"}</td>
                      <td>{formatMoney(pd.defaultRate)}</td>
                      <td>
                        <span
                          className={`${styles.status} ${pd.isActive ? styles.issued : styles.cancelled}`}
                        >
                          {pd.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className={styles.rowActions}>
                        <button
                          onClick={() => openEdit(pd)}
                          title="Edit product"
                          aria-label="Edit product"
                        >
                          <Pencil size={14} />
                        </button>
                        {pd.isActive && (
                          <button
                            onClick={() => void handleDeactivate(pd.id)}
                            title="Deactivate product"
                            aria-label="Deactivate product"
                          >
                            <Archive size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toast && (
        <p role="status" className={styles.toast}>
          {toast}
        </p>
      )}

      {modalOpen && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeading}>
              <div>
                <h2>
                  {editingId
                    ? `Edit ${section.slice(0, -1)}`
                    : createLabel}
                </h2>
                <p>Saved to {businessName}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className={styles.formGrid}>
              {section === "parties" && (
                <>
                  <FormInput
                    label="Party / Display Name *"
                    required
                    value={String(form.name ?? "")}
                    onChange={(v) => setForm({ ...form, name: v })}
                  />
                  <FormSelect
                    label="Party Type"
                    value={String(form.partyType ?? "CUSTOMER")}
                    onChange={(v) => setForm({ ...form, partyType: v })}
                    options={[
                      ["CUSTOMER", "Customer"],
                      ["SUPPLIER", "Supplier"],
                      ["CONTRACTOR", "Contractor"],
                      ["BOTH", "Both (Customer & Supplier)"],
                      ["OTHER", "Other"],
                    ]}
                  />
                  <FormInput
                    label="Company Name"
                    value={String(form.companyName ?? "")}
                    onChange={(v) => setForm({ ...form, companyName: v })}
                  />
                  <FormInput
                    label="Contact Person"
                    value={String(form.contactPerson ?? "")}
                    onChange={(v) => setForm({ ...form, contactPerson: v })}
                  />
                  <FormInput
                    label="Phone Number"
                    value={String(form.phone ?? "")}
                    onChange={(v) => setForm({ ...form, phone: v })}
                  />
                  <FormInput
                    label="Email Address"
                    type="email"
                    value={String(form.email ?? "")}
                    onChange={(v) => setForm({ ...form, email: v })}
                  />
                  <FormInput
                    label="BIN / TIN / Tax ID"
                    value={String(form.taxId ?? "")}
                    onChange={(v) => setForm({ ...form, taxId: v })}
                  />
                  <FormInput
                    label="Address"
                    value={String(form.address ?? "")}
                    onChange={(v) => setForm({ ...form, address: v })}
                  />
                  <FormInput
                    label="Internal Notes"
                    fullWidth
                    value={String(form.notes ?? "")}
                    onChange={(v) => setForm({ ...form, notes: v })}
                  />
                  {editingId && (
                    <label
                      className={styles.checkboxField}
                      style={{ gridColumn: "1 / -1" }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(form.isActive)}
                        onChange={(e) =>
                          setForm({ ...form, isActive: e.target.checked })
                        }
                      />
                      <span>Active party</span>
                    </label>
                  )}
                </>
              )}

              {section === "projects" && (
                <>
                  <FormInput
                    label="Project Name *"
                    required
                    value={String(form.name ?? "")}
                    onChange={(v) => setForm({ ...form, name: v })}
                  />
                  <FormSelect
                    label="Project Category"
                    value={String(form.projectType ?? "LOCAL")}
                    onChange={(v) => setForm({ ...form, projectType: v })}
                    options={[
                      ["LOCAL", "Local Project"],
                      ["TENDER", "Government Tender"],
                    ]}
                  />
                  <FormSelect
                    label="Associated Customer / Authority"
                    value={String(form.partyId ?? "")}
                    onChange={(v) => setForm({ ...form, partyId: v })}
                    options={[
                      ["", "None linked"],
                      ...parties.map((p) => [p.id, p.name] as [string, string]),
                    ]}
                  />
                  <FormSelect
                    label="Project Status"
                    value={String(form.status ?? "ACTIVE")}
                    onChange={(v) => setForm({ ...form, status: v })}
                    options={[
                      ["PLANNING", "Planning"],
                      ["ACTIVE", "Active"],
                      ["COMPLETED", "Completed"],
                      ["CANCELLED", "Cancelled"],
                    ]}
                  />

                  {form.projectType === "TENDER" && (
                    <>
                      <div className={styles.formDivider}>
                        Government Tender Details
                      </div>
                      <FormInput
                        label="Tender Number"
                        value={String(form.tenderNumber ?? "")}
                        onChange={(v) => setForm({ ...form, tenderNumber: v })}
                      />
                      <FormInput
                        label="e-GP Tender ID"
                        value={String(form.tenderId ?? "")}
                        onChange={(v) => setForm({ ...form, tenderId: v })}
                      />
                      <FormInput
                        label="Work Order Number"
                        value={String(form.workOrderNumber ?? "")}
                        onChange={(v) => setForm({ ...form, workOrderNumber: v })}
                      />
                      <FormInput
                        label="Department / Authority"
                        value={String(form.department ?? "")}
                        onChange={(v) => setForm({ ...form, department: v })}
                      />
                    </>
                  )}

                  <FormInput
                    label="Project Location"
                    fullWidth
                    value={String(form.location ?? "")}
                    onChange={(v) => setForm({ ...form, location: v })}
                  />
                  <FormInput
                    label="Start Date"
                    type="date"
                    value={String(form.startDate ?? "")}
                    onChange={(v) => setForm({ ...form, startDate: v })}
                  />
                  <FormInput
                    label="End Date"
                    type="date"
                    value={String(form.endDate ?? "")}
                    onChange={(v) => setForm({ ...form, endDate: v })}
                  />
                  <FormInput
                    label="Project Scope / Description"
                    fullWidth
                    value={String(form.description ?? "")}
                    onChange={(v) => setForm({ ...form, description: v })}
                  />
                </>
              )}

              {section === "products" && (
                <>
                  <FormInput
                    label="Product / Item Name *"
                    required
                    value={String(form.name ?? "")}
                    onChange={(v) => setForm({ ...form, name: v })}
                  />
                  <FormInput
                    label="SKU / Code"
                    value={String(form.sku ?? "")}
                    onChange={(v) => setForm({ ...form, sku: v })}
                  />
                  <FormInput
                    label="Unit (e.g. Yard, CFT, Bag, Pcs)"
                    value={String(form.unit ?? "")}
                    onChange={(v) => setForm({ ...form, unit: v })}
                  />
                  <FormInput
                    label="Default Rate (BDT)"
                    type="number"
                    step="0.01"
                    min="0"
                    value={String(form.defaultRate ?? "")}
                    onChange={(v) => setForm({ ...form, defaultRate: v })}
                  />
                  <FormInput
                    label="Default Description / Specs"
                    fullWidth
                    value={String(form.description ?? "")}
                    onChange={(v) => setForm({ ...form, description: v })}
                  />
                  {editingId && (
                    <label
                      className={styles.checkboxField}
                      style={{ gridColumn: "1 / -1" }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(form.isActive)}
                        onChange={(e) =>
                          setForm({ ...form, isActive: e.target.checked })
                        }
                      />
                      <span>Active catalog item</span>
                    </label>
                  )}
                </>
              )}

              {error && <p className={styles.formError}>{error}</p>}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button disabled={busy} className={styles.primaryButton}>
                  <Check size={15} />
                  {busy ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function FormInput({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  fullWidth = false,
  min,
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  fullWidth?: boolean;
  min?: string;
  step?: string;
}) {
  return (
    <label
      className={styles.field}
      style={fullWidth ? { gridColumn: "1 / -1" } : undefined}
    >
      <span>{label}</span>
      <input
        required={required}
        type={type}
        min={min}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function FormSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([val, text]) => (
          <option key={val} value={val}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
