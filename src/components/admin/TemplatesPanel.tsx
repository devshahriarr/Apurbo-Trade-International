"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Archive, Check, Pencil, Plus, Star, X } from "lucide-react";
import { DesignVariant, DocumentType } from "@prisma/client";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { useAdminBusiness } from "./AdminBusinessContext";
import {
  DOCUMENT_TYPE_CONFIG,
  DOCUMENT_TYPE_OPTIONS,
} from "@/features/documents/document-config";
import type { AdminTemplate, TemplateConfig } from "./types";

const styles = { ...shellStyles, ...contentStyles };

interface TemplateFormState {
  documentType: DocumentType;
  name: string;
  designVariant: DesignVariant;
  pageSize: "A4" | "A5" | "LETTER" | "CUSTOM";
  isDefault: boolean;
  config: TemplateConfig;
}

const defaultFormState: TemplateFormState = {
  documentType: DocumentType.INVOICE,
  name: "",
  designVariant: DesignVariant.MODERN,
  pageSize: "A4",
  isDefault: false,
  config: {
    showLogo: true,
    showHeader: true,
    showFooter: true,
    showRateColumns: true,
    showRemarksColumn: false,
    orientation: "portrait",
    copiesPerPage: 1,
    watermarkText: "",
    primarySignatureLabel: "",
    secondarySignatureLabel: "",
  },
};

export default function TemplatesPanel() {
  const { id: businessId, name: businessName } = useAdminBusiness();
  const [rows, setRows] = useState<AdminTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTemplate | null>(null);
  const [form, setForm] = useState<TemplateFormState>(defaultFormState);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const fetchTemplates = useCallback(async () => {
    if (!businessId) return;
    try {
      const res = await fetch(`/api/v1/templates?businessId=${businessId}`);
      const data = res.ok ? await res.json() : [];
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    fetch(`/api/v1/templates?businessId=${businessId}`)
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
  }, [businessId]);

  function openCreate() {
    setEditing(null);
    setError("");
    setForm(defaultFormState);
    setModalOpen(true);
  }

  function openEdit(t: AdminTemplate) {
    setEditing(t);
    setError("");
    const cfg = (t.config ?? {}) as TemplateConfig;
    setForm({
      documentType: t.documentType,
      name: t.name,
      designVariant: t.designVariant,
      pageSize: (t.pageSize as TemplateFormState["pageSize"]) || "A4",
      isDefault: t.isDefault,
      config: {
        showLogo: cfg.showLogo ?? true,
        showHeader: cfg.showHeader ?? true,
        showFooter: cfg.showFooter ?? true,
        showRateColumns: cfg.showRateColumns ?? true,
        showRemarksColumn: cfg.showRemarksColumn ?? false,
        orientation: cfg.orientation ?? "portrait",
        copiesPerPage: cfg.copiesPerPage ?? (t.designVariant === "ORIGINAL" ? 2 : 1),
        watermarkText: cfg.watermarkText ?? "",
        primarySignatureLabel: cfg.primarySignatureLabel ?? "",
        secondarySignatureLabel: cfg.secondarySignatureLabel ?? "",
      },
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!businessId) return;
    setBusy(true);
    setError("");

    const payload = editing
      ? {
          name: form.name,
          designVariant: form.designVariant,
          pageSize: form.pageSize,
          isDefault: form.isDefault,
          config: form.config,
        }
      : {
          businessId,
          ...form,
        };

    const res = await fetch(
      editing ? `/api/v1/templates/${editing.id}` : "/api/v1/templates",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    const result = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      setError(result.error ?? "Unable to save template.");
      return;
    }

    setModalOpen(false);
    setEditing(null);
    setToast(editing ? "Template updated." : "Template created.");
    void fetchTemplates();
  }

  async function setDefault(t: AdminTemplate) {
    const res = await fetch(`/api/v1/templates/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      setToast(`"${t.name}" set as default for ${DOCUMENT_TYPE_CONFIG[t.documentType]?.label}.`);
      void fetchTemplates();
    }
  }

  async function handleDelete(t: AdminTemplate) {
    if (!window.confirm(`Remove or deactivate template "${t.name}"?`)) return;
    const res = await fetch(`/api/v1/templates/${t.id}`, { method: "DELETE" });
    if (res.ok) {
      setToast("Template removed.");
      void fetchTemplates();
    }
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>{businessName.toUpperCase()}</p>
          <h1>Templates</h1>
          <p>
            Configure Original (side-by-side voucher) or Modern layouts, page
            sizes, watermarks, and signatures.
          </p>
        </div>
        <button className={styles.primaryButton} onClick={openCreate}>
          <Plus size={16} />
          Add template
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h2>Print templates</h2>
            <p>
              {rows.length} {rows.length === 1 ? "template" : "templates"} configured
              for {businessName}
            </p>
          </div>
        </div>

        {loading && !rows.length ? (
          <div className={styles.empty}>Loading templates…</div>
        ) : !rows.length ? (
          <div className={styles.empty}>
            <p>
              No custom templates configured yet. System defaults will be used
              until you add one.
            </p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Template Name</th>
                  <th>Document Type</th>
                  <th>Design</th>
                  <th>Paper &amp; Copies</th>
                  <th>Default</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => {
                  const cfg = (t.config ?? {}) as TemplateConfig;
                  return (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.name}</strong>
                        {!t.isActive && (
                          <small className={styles.subCell}>Inactive</small>
                        )}
                      </td>
                      <td>
                        {DOCUMENT_TYPE_CONFIG[t.documentType]?.label ??
                          t.documentType}
                      </td>
                      <td>
                        <span className={styles.pill}>{t.designVariant}</span>
                      </td>
                      <td>
                        {t.pageSize} · {cfg.orientation ?? "portrait"} ·{" "}
                        {cfg.copiesPerPage ?? 1}x copy
                      </td>
                      <td>
                        {t.isDefault ? (
                          <span className={`${styles.status} ${styles.issued}`}>
                            Default
                          </span>
                        ) : (
                          <button
                            className={styles.editLink}
                            onClick={() => void setDefault(t)}
                          >
                            Set default
                          </button>
                        )}
                      </td>
                      <td className={styles.rowActions}>
                        {!t.isDefault && (
                          <button
                            onClick={() => void setDefault(t)}
                            title="Set as default"
                            aria-label="Set as default"
                          >
                            <Star size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => openEdit(t)}
                          title="Configure template"
                          aria-label="Configure template"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => void handleDelete(t)}
                          title="Delete or deactivate"
                          aria-label="Delete template"
                        >
                          <Archive size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
          <form className={styles.modal} onSubmit={handleSave}>
            <div className={styles.modalHeading}>
              <div>
                <h2>{editing ? "Configure template" : "Add print template"}</h2>
                <p>Applies to {businessName} documents.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Document Type</span>
                <select
                  disabled={Boolean(editing)}
                  value={form.documentType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      documentType: e.target.value as DocumentType,
                    })
                  }
                >
                  {DOCUMENT_TYPE_OPTIONS.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                <span>Template Name *</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. ATI 2-Up Cash Memo"
                />
              </label>

              <label className={styles.field}>
                <span>Design Variant</span>
                <select
                  value={form.designVariant}
                  onChange={(e) => {
                    const variant = e.target.value as DesignVariant;
                    setForm({
                      ...form,
                      designVariant: variant,
                      config: {
                        ...form.config,
                        copiesPerPage: variant === "ORIGINAL" ? 2 : 1,
                        orientation:
                          variant === "ORIGINAL" ? "landscape" : "portrait",
                      },
                    });
                  }}
                >
                  <option value="MODERN">Modern (Clean Corporate)</option>
                  <option value="ORIGINAL">Original (Legacy Printed Form)</option>
                </select>
              </label>

              <label className={styles.field}>
                <span>Page Size</span>
                <select
                  value={form.pageSize}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      pageSize: e.target.value as TemplateFormState["pageSize"],
                    })
                  }
                >
                  <option value="A4">A4</option>
                  <option value="A5">A5</option>
                  <option value="LETTER">Letter</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </label>

              <label className={styles.field}>
                <span>Orientation</span>
                <select
                  value={form.config.orientation ?? "portrait"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      config: {
                        ...form.config,
                        orientation: e.target.value as "portrait" | "landscape",
                      },
                    })
                  }
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape (Ideal for 2 copies)</option>
                </select>
              </label>

              <label className={styles.field}>
                <span>Copies Per Page</span>
                <select
                  value={String(form.config.copiesPerPage ?? 1)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      config: {
                        ...form.config,
                        copiesPerPage: Number(e.target.value),
                      },
                    })
                  }
                >
                  <option value="1">1 Copy (Full Page)</option>
                  <option value="2">2 Copies Side-by-Side (Office &amp; Client)</option>
                </select>
              </label>

              <div className={styles.formDivider}>Layout &amp; Branding Options</div>

              <label className={styles.field}>
                <span>Watermark Text (optional)</span>
                <input
                  value={form.config.watermarkText ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      config: { ...form.config, watermarkText: e.target.value },
                    })
                  }
                  placeholder="e.g. ORIGINAL / ATI"
                />
              </label>

              <label className={styles.field}>
                <span>Left Signature Label</span>
                <input
                  value={form.config.primarySignatureLabel ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      config: {
                        ...form.config,
                        primarySignatureLabel: e.target.value,
                      },
                    })
                  }
                  placeholder="Receiver signature"
                />
              </label>

              <label className={styles.field}>
                <span>Right Signature Label</span>
                <input
                  value={form.config.secondarySignatureLabel ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      config: {
                        ...form.config,
                        secondarySignatureLabel: e.target.value,
                      },
                    })
                  }
                  placeholder="Authorized signature"
                />
              </label>

              <div className={styles.checkboxGroup}>
                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={form.config.showLogo ?? true}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        config: { ...form.config, showLogo: e.target.checked },
                      })
                    }
                  />
                  <span>Show Logo</span>
                </label>

                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={form.config.showHeader ?? true}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        config: { ...form.config, showHeader: e.target.checked },
                      })
                    }
                  />
                  <span>Show Header</span>
                </label>

                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={form.config.showFooter ?? true}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        config: { ...form.config, showFooter: e.target.checked },
                      })
                    }
                  />
                  <span>Show Footer</span>
                </label>

                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={form.config.showRemarksColumn ?? false}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        config: {
                          ...form.config,
                          showRemarksColumn: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Dedicated Remarks Column</span>
                </label>

                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) =>
                      setForm({ ...form, isDefault: e.target.checked })
                    }
                  />
                  <span>Set as Default Template</span>
                </label>
              </div>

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
                  {busy ? "Saving…" : "Save template"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
