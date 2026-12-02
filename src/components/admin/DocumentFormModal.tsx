"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import { DocumentType } from "@prisma/client";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import {
  DOCUMENT_TYPE_CONFIG,
  DOCUMENT_TYPE_OPTIONS,
  type DocumentCustomFieldKey,
} from "@/features/documents/document-config";
import { amountInWords } from "@/features/documents/amount-words";
import {
  formatMoney,
  type AdminDocument,
  type AdminParty,
  type AdminProduct,
  type AdminProject,
  type AdminTemplate,
} from "./types";

const styles = { ...shellStyles, ...contentStyles };

type DraftLine = {
  productId: string;
  description: string;
  quantity: string;
  unit: string;
  rate: string;
  remarks: string;
};

interface DocumentFormModalProps {
  businessId: string;
  businessName: string;
  editingDocument: AdminDocument | null;
  parties: AdminParty[];
  projects: AdminProject[];
  products: AdminProduct[];
  templates: AdminTemplate[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const CUSTOM_FIELD_META: Record<
  DocumentCustomFieldKey,
  { label: string; type?: string; placeholder?: string; options?: string[] }
> = {
  title: { label: "Custom Document Title", placeholder: "e.g. Gate Pass / Certificate" },
  amount: { label: "Receipt Amount (BDT) *", type: "number", placeholder: "0.00" },
  purpose: { label: "Payment Purpose *", placeholder: "e.g. Against Invoice #ATI-INV-0001" },
  paymentMethod: {
    label: "Payment Method",
    options: ["Cash", "Bank Transfer", "Cheque", "bKash", "Nagad", "Pay Order"],
  },
  paymentReference: { label: "Cheque / Transaction Ref.", placeholder: "Cheque no. or Txn ID" },
  receivedBy: { label: "Received By", placeholder: "Name of recipient" },
  vehicleNumber: { label: "Vehicle / Truck Number", placeholder: "e.g. Dhaka Metro-Ta-11-..." },
  driverName: { label: "Driver Name", placeholder: "Driver name & phone" },
  deliveryTerms: { label: "Delivery Terms", placeholder: "e.g. Within 7 working days" },
  paymentTerms: { label: "Payment Terms", placeholder: "e.g. 50% advance, 50% on delivery" },
  deliveryAddress: { label: "Delivery Address", placeholder: "Site or warehouse address" },
  expectedDeliveryDate: { label: "Expected Delivery Date", type: "date" },
  workDescription: { label: "Work Description", placeholder: "Detailed scope of work" },
  location: { label: "Site / Work Location", placeholder: "Project site address" },
  deadline: { label: "Completion Deadline", type: "date" },
};

function buildInitialForm(doc: AdminDocument | null): Record<string, string> {
  if (!doc) {
    return {
      documentType: DocumentType.INVOICE,
      documentDate: new Date().toISOString().slice(0, 10),
    };
  }
  const cf = (doc.customFields ?? {}) as Record<string, unknown>;
  const base: Record<string, string> = {
    documentType: doc.documentType,
    documentDate: doc.documentDate ? String(doc.documentDate).slice(0, 10) : "",
    validUntil: doc.validUntil ? String(doc.validUntil).slice(0, 10) : "",
    partyId: doc.partyId ?? "",
    projectId: doc.projectId ?? "",
    templateId: doc.templateId ?? "",
    referenceNumber: doc.referenceNumber ?? "",
    subject: doc.subject ?? "",
    discountType: doc.discountType ?? "",
    discountValue: doc.discountValue != null ? String(doc.discountValue) : "",
    taxRate: doc.taxRate != null ? String(doc.taxRate) : "",
    notes: doc.notes ?? "",
    terms: doc.terms ?? "",
  };
  for (const key of Object.keys(CUSTOM_FIELD_META)) {
    base[key] = cf[key] != null ? String(cf[key]) : "";
  }
  return base;
}

function buildInitialLines(doc: AdminDocument | null): DraftLine[] {
  if (!doc?.items?.length) {
    return [{ productId: "", description: "", quantity: "1", unit: "", rate: "", remarks: "" }];
  }
  return doc.items.map((item) => ({
    productId: item.productId ?? "",
    description: item.description,
    quantity: String(item.quantity),
    unit: item.unit ?? "",
    rate: item.rate != null ? String(item.rate) : "",
    remarks: item.remarks ?? "",
  }));
}

export default function DocumentFormModal({
  businessId,
  businessName,
  editingDocument,
  parties,
  projects,
  products,
  templates,
  onClose,
  onSaved,
}: DocumentFormModalProps) {
  const [form, setForm] = useState<Record<string, string>>(() =>
    buildInitialForm(editingDocument)
  );
  const [lineItems, setLineItems] = useState<DraftLine[]>(() =>
    buildInitialLines(editingDocument)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const activeType = (form.documentType || DocumentType.INVOICE) as DocumentType;
  const typeConfig = DOCUMENT_TYPE_CONFIG[activeType];

  const matchingTemplates = useMemo(
    () => templates.filter((t) => t.isActive && t.documentType === activeType),
    [templates, activeType]
  );

  // Live preview calculations (server remains authoritative on save)
  const preview = useMemo(() => {
    const validLines = lineItems.filter((l) => l.description.trim());
    const totalQty = validLines.reduce(
      (sum, l) => sum + (Number(l.quantity) || 0),
      0
    );

    if (activeType === DocumentType.MONEY_RECEIPT) {
      const amt = Number(form.amount || 0);
      return {
        totalQty,
        subtotal: null,
        discount: 0,
        tax: 0,
        total: amt > 0 ? amt : null,
        words: amt > 0 ? amountInWords(amt) : "",
      };
    }

    const hasRates =
      typeConfig.requiresLineItemRates ||
      validLines.some((l) => l.rate !== "" && Number(l.rate) >= 0);
    if (!hasRates) {
      return { totalQty, subtotal: null, discount: 0, tax: 0, total: null, words: "" };
    }

    const subtotal = validLines.reduce(
      (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.rate) || 0),
      0
    );
    const discVal = Number(form.discountValue || 0);
    const discount =
      typeConfig.supportsDiscountAndTax && discVal > 0
        ? form.discountType === "PERCENTAGE"
          ? (subtotal * discVal) / 100
          : discVal
        : 0;
    const taxRate = Number(form.taxRate || 0);
    const tax =
      typeConfig.supportsDiscountAndTax && taxRate > 0
        ? ((subtotal - discount) * taxRate) / 100
        : 0;
    const total = Math.max(0, subtotal - discount + tax);

    return {
      totalQty,
      subtotal,
      discount,
      tax,
      total,
      words: total > 0 ? amountInWords(total) : "",
    };
  }, [lineItems, form, activeType, typeConfig]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    const customFields: Record<string, string> = {};
    for (const key of typeConfig.customFields) {
      if (form[key] !== undefined && form[key] !== "") {
        customFields[key] = form[key];
      }
    }

    const itemsPayload = typeConfig.supportsLineItems
      ? lineItems
          .filter((l) => l.description.trim())
          .map((l) => ({
            productId: l.productId || null,
            description: l.description.trim(),
            quantity: l.quantity || "1",
            unit: l.unit.trim() || null,
            rate: l.rate === "" ? null : l.rate,
            remarks: l.remarks.trim() || null,
          }))
      : [];

    const payload: Record<string, unknown> = {
      ...(editingDocument ? {} : { businessId, documentType: activeType }),
      documentDate: form.documentDate || new Date().toISOString().slice(0, 10),
      validUntil: typeConfig.supportsValidUntil && form.validUntil ? form.validUntil : null,
      partyId: form.partyId || null,
      projectId: form.projectId || null,
      templateId: form.templateId || null,
      partyRole: typeConfig.defaultPartyRole,
      referenceNumber: form.referenceNumber?.trim() || null,
      subject: form.subject?.trim() || null,
      discountType:
        typeConfig.supportsDiscountAndTax && form.discountType
          ? form.discountType
          : null,
      discountValue:
        typeConfig.supportsDiscountAndTax && form.discountValue
          ? form.discountValue
          : null,
      taxRate:
        typeConfig.supportsDiscountAndTax && form.taxRate ? form.taxRate : null,
      notes: form.notes?.trim() || null,
      terms: form.terms?.trim() || null,
      customFields,
      items: itemsPayload,
    };

    const url = editingDocument
      ? `/api/v1/documents/${editingDocument.id}`
      : "/api/v1/documents";

    const res = await fetch(url, {
      method: editingDocument ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      setError(result.error ?? "Unable to save draft. Check required fields.");
      return;
    }

    onSaved(
      editingDocument
        ? "Draft updated successfully."
        : `${typeConfig.label} draft created.`
    );
  }

  return (
    <div
      className={styles.modalBackdrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`${styles.modal} ${styles.modalWide}`}>
        <div className={styles.modalHeading}>
          <div>
            <h2>
              {editingDocument
                ? `Edit ${typeConfig.label} Draft`
                : `New ${typeConfig.label}`}
            </h2>
            <p>Saved to {businessName}. Totals are verified on the server.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.formGrid}>
          {/* Core Document Header */}
          <label className={styles.field}>
            <span>Document Type</span>
            <select
              disabled={Boolean(editingDocument)}
              value={activeType}
              onChange={(e) =>
                setForm({
                  ...form,
                  documentType: e.target.value,
                  templateId: "",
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
            <span>Document Date *</span>
            <input
              required
              type="date"
              value={form.documentDate ?? ""}
              onChange={(e) => setForm({ ...form, documentDate: e.target.value })}
            />
          </label>

          <label className={styles.field}>
            <span>{typeConfig.partyLabel}</span>
            <select
              value={form.partyId ?? ""}
              onChange={(e) => setForm({ ...form, partyId: e.target.value })}
            >
              <option value="">No party selected</option>
              {parties
                .filter((p) => p.isActive)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.companyName ? ` (${p.companyName})` : ""}
                  </option>
                ))}
            </select>
          </label>

          <label className={styles.field}>
            <span>Linked Project (optional)</span>
            <select
              value={form.projectId ?? ""}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              <option value="">No project linked</option>
              {projects.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name} ({pr.projectType === "TENDER" ? "Tender" : "Local"})
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span>Print Template</span>
            <select
              value={form.templateId ?? ""}
              onChange={(e) => setForm({ ...form, templateId: e.target.value })}
            >
              <option value="">Default {typeConfig.label} layout</option>
              {matchingTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.designVariant} ({t.pageSize})
                </option>
              ))}
            </select>
          </label>

          {typeConfig.supportsValidUntil ? (
            <label className={styles.field}>
              <span>Valid Until</span>
              <input
                type="date"
                value={form.validUntil ?? ""}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              />
            </label>
          ) : (
            <label className={styles.field}>
              <span>Reference Number</span>
              <input
                value={form.referenceNumber ?? ""}
                onChange={(e) =>
                  setForm({ ...form, referenceNumber: e.target.value })
                }
                placeholder="Work order, PO, or Challan ref."
              />
            </label>
          )}

          {typeConfig.supportsValidUntil && (
            <label className={styles.field}>
              <span>Reference Number</span>
              <input
                value={form.referenceNumber ?? ""}
                onChange={(e) =>
                  setForm({ ...form, referenceNumber: e.target.value })
                }
                placeholder="Inquiry or tender reference"
              />
            </label>
          )}

          <label
            className={styles.field}
            style={
              typeConfig.supportsValidUntil ? undefined : { gridColumn: "1 / -1" }
            }
          >
            <span>Subject</span>
            <input
              value={form.subject ?? ""}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Brief subject or summary"
            />
          </label>

          {/* Type-Specific Custom Fields */}
          {typeConfig.customFields.length > 0 && (
            <>
              <div className={styles.formDivider}>
                {typeConfig.label} Specific Fields
              </div>
              {typeConfig.customFields.map((key) => {
                const meta = CUSTOM_FIELD_META[key];
                return (
                  <label className={styles.field} key={key}>
                    <span>{meta.label}</span>
                    {meta.options ? (
                      <select
                        value={form[key] ?? ""}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      >
                        <option value="">Select…</option>
                        {meta.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={meta.type ?? "text"}
                        step={meta.type === "number" ? "0.01" : undefined}
                        min={meta.type === "number" ? "0" : undefined}
                        placeholder={meta.placeholder}
                        value={form[key] ?? ""}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      />
                    )}
                  </label>
                );
              })}
            </>
          )}

          {/* Multi-Row Line Items */}
          {typeConfig.supportsLineItems && (
            <>
              <div className={styles.formDivider}>
                Document Line Items{" "}
                {!typeConfig.requiresLineItemRates && "(Rates optional)"}
              </div>
              {lineItems.map((line, index) => (
                <div className={styles.lineItem} key={index}>
                  <strong>
                    Line {index + 1}
                    {line.rate !== "" && Number(line.quantity) > 0
                      ? ` · ${formatMoney(Number(line.quantity) * Number(line.rate))}`
                      : ""}
                  </strong>
                  <label>
                    Catalog item
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const selected = products.find(
                          (p) => p.id === e.target.value
                        );
                        setLineItems(
                          lineItems.map((item, i) =>
                            i === index
                              ? {
                                  ...item,
                                  productId: e.target.value,
                                  description: selected?.name ?? item.description,
                                  unit: selected?.unit ?? item.unit,
                                  rate:
                                    typeConfig.requiresLineItemRates &&
                                    selected?.defaultRate != null
                                      ? String(selected.defaultRate)
                                      : item.rate,
                                }
                              : item
                          )
                        );
                      }}
                    >
                      <option value="">Custom item</option>
                      {products
                        .filter((p) => p.isActive)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.unit ? ` (${p.unit})` : ""}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label>
                    Description *
                    <input
                      required
                      type="text"
                      value={line.description}
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((item, i) =>
                            i === index
                              ? { ...item, description: e.target.value }
                              : item
                          )
                        )
                      }
                    />
                  </label>

                  <label>
                    Qty
                    <input
                      required
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={line.quantity}
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((item, i) =>
                            i === index ? { ...item, quantity: e.target.value } : item
                          )
                        )
                      }
                    />
                  </label>

                  <label>
                    Unit
                    <input
                      value={line.unit}
                      placeholder="Yds / Bag"
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((item, i) =>
                            i === index ? { ...item, unit: e.target.value } : item
                          )
                        )
                      }
                    />
                  </label>

                  <label>
                    Rate{typeConfig.requiresLineItemRates ? " *" : ""}
                    <input
                      required={typeConfig.requiresLineItemRates}
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.rate}
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((item, i) =>
                            i === index ? { ...item, rate: e.target.value } : item
                          )
                        )
                      }
                    />
                  </label>

                  {lineItems.length > 1 ? (
                    <button
                      type="button"
                      className={styles.removeLine}
                      onClick={() =>
                        setLineItems(lineItems.filter((_, i) => i !== index))
                      }
                      aria-label={`Remove line ${index + 1}`}
                    >
                      <X size={14} />
                    </button>
                  ) : (
                    <span />
                  )}

                  <label style={{ gridColumn: "1 / -1" }}>
                    Line Remarks (optional)
                    <input
                      type="text"
                      placeholder="Color, size, variation, or delivery note"
                      value={line.remarks}
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((item, i) =>
                            i === index ? { ...item, remarks: e.target.value } : item
                          )
                        )
                      }
                    />
                  </label>
                </div>
              ))}

              <button
                type="button"
                className={styles.addLine}
                onClick={() =>
                  setLineItems([
                    ...lineItems,
                    {
                      productId: "",
                      description: "",
                      quantity: "1",
                      unit: "",
                      rate: "",
                      remarks: "",
                    },
                  ])
                }
              >
                <Plus size={14} />
                Add a line item
              </button>
            </>
          )}

          {/* Discount & Tax */}
          {typeConfig.supportsDiscountAndTax && (
            <>
              <div className={styles.formDivider}>Discounts &amp; Tax</div>
              <label className={styles.field}>
                <span>Discount Type</span>
                <select
                  value={form.discountType ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, discountType: e.target.value })
                  }
                >
                  <option value="">No discount</option>
                  <option value="FIXED">Fixed Amount (BDT)</option>
                  <option value="PERCENTAGE">Percentage (%)</option>
                </select>
              </label>

              <label className={styles.field}>
                <span>Discount Value</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discountValue ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, discountValue: e.target.value })
                  }
                />
              </label>

              <label className={styles.field}>
                <span>Tax / VAT Rate (%)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.taxRate ?? ""}
                  onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                />
              </label>
            </>
          )}

          {/* Live Calculation Summary Box */}
          <div className={styles.previewBanner}>
            <div>
              {typeConfig.supportsLineItems && (
                <span>
                  Total Qty: <strong>{preview.totalQty}</strong>
                </span>
              )}
              {preview.subtotal != null && (
                <span>
                  Subtotal: <strong>{formatMoney(preview.subtotal)}</strong>
                </span>
              )}
              {preview.discount > 0 && (
                <span>
                  Discount: <strong>−{formatMoney(preview.discount)}</strong>
                </span>
              )}
              {preview.tax > 0 && (
                <span>
                  Tax: <strong>+{formatMoney(preview.tax)}</strong>
                </span>
              )}
              {preview.total != null && (
                <span>
                  Grand Total: <strong>{formatMoney(preview.total)}</strong>
                </span>
              )}
            </div>
            {preview.words && <small>In words: {preview.words}</small>}
          </div>

          <div className={styles.formDivider}>Notes &amp; Terms</div>
          <label className={styles.field}>
            <span>Notes</span>
            <input
              value={form.notes ?? ""}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Visible on printed document"
            />
          </label>
          <label className={styles.field}>
            <span>Terms &amp; Conditions</span>
            <input
              value={form.terms ?? ""}
              onChange={(e) => setForm({ ...form, terms: e.target.value })}
              placeholder="Warranty, payment, or delivery terms"
            />
          </label>

          {error && <p className={styles.formError}>{error}</p>}

          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={onClose}
            >
              Cancel
            </button>
            <button disabled={busy} className={styles.primaryButton}>
              <Check size={15} />
              {busy ? "Saving…" : editingDocument ? "Save draft" : "Create draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

