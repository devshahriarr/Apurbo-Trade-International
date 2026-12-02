"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Search, X } from "lucide-react";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { useAdminBusiness } from "./AdminBusinessContext";
import { DOCUMENT_TYPE_OPTIONS } from "@/features/documents/document-config";
import DocumentTable from "./DocumentTable";
import DocumentFormModal from "./DocumentFormModal";
import DocumentDetailModal from "./DocumentDetailModal";
import {
  formatMoney,
  type AdminDocument,
  type AdminParty,
  type AdminProduct,
  type AdminProject,
  type AdminTemplate,
} from "./types";

const styles = { ...shellStyles, ...contentStyles };
const PAGE_SIZE = 20;

export default function DocumentsPanel({ mode }: { mode: "documents" | "reports" }) {
  const { id: businessId, name: businessName } = useAdminBusiness();

  const [rows, setRows] = useState<AdminDocument[]>([]);
  const [parties, setParties] = useState<AdminParty[]>([]);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [templates, setTemplates] = useState<AdminTemplate[]>([]);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterParty, setFilterParty] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<AdminDocument | null>(null);
  const [viewingDocId, setViewingDocId] = useState<string | null>(null);
  const [cancellingDoc, setCancellingDoc] = useState<AdminDocument | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);

  const queryString = useMemo(() => {
    const q = new URLSearchParams({ businessId, q: search });
    if (filterType) q.set("type", filterType);
    if (filterStatus) q.set("status", filterStatus);
    if (filterParty) q.set("partyId", filterParty);
    if (filterProject) q.set("projectId", filterProject);
    if (fromDate) q.set("from", fromDate);
    if (toDate) q.set("to", toDate);
    return q.toString();
  }, [
    businessId,
    search,
    filterType,
    filterStatus,
    filterParty,
    filterProject,
    fromDate,
    toDate,
  ]);

  const fetchDocuments = useCallback(async () => {
    if (!businessId) return;
    try {
      const res = await fetch(`/api/v1/documents?${queryString}`);
      const data = res.ok ? await res.json() : [];
      setRows(Array.isArray(data) ? data : []);
      setPage(1);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [businessId, queryString]);

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    fetch(`/api/v1/documents?${queryString}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) {
          setRows(Array.isArray(data) ? data : []);
          setPage(1);
        }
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
  }, [businessId, queryString]);

  useEffect(() => {
    if (!businessId) return;
    Promise.all([
      fetch(`/api/v1/parties?businessId=${businessId}`).then((r) =>
        r.ok ? r.json() : []
      ),
      fetch(`/api/v1/projects?businessId=${businessId}`).then((r) =>
        r.ok ? r.json() : []
      ),
      fetch(`/api/v1/products?businessId=${businessId}`).then((r) =>
        r.ok ? r.json() : []
      ),
      fetch(`/api/v1/templates?businessId=${businessId}`).then((r) =>
        r.ok ? r.json() : []
      ),
    ])
      .then(([pa, pr, pd, tp]) => {
        setParties(Array.isArray(pa) ? pa : []);
        setProjects(Array.isArray(pr) ? pr : []);
        setProducts(Array.isArray(pd) ? pd : []);
        setTemplates(Array.isArray(tp) ? tp : []);
      })
      .catch(() => {});
  }, [businessId]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pagedRows = useMemo(
    () => rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [rows, page]
  );

  const reportMetrics = useMemo(() => {
    let issuedTotal = 0;
    let draftCount = 0;
    let issuedCount = 0;
    let cancelledCount = 0;
    for (const r of rows) {
      if (r.status === "DRAFT") draftCount++;
      if (r.status === "ISSUED") {
        issuedCount++;
        if (r.totalAmount != null) issuedTotal += Number(r.totalAmount) || 0;
      }
      if (r.status === "CANCELLED") cancelledCount++;
    }
    return { issuedTotal, draftCount, issuedCount, cancelledCount };
  }, [rows]);

  function exportCsv() {
    const quote = (value: unknown) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [
      ["Number", "Type", "Party", "Project", "Subject", "Date", "Amount", "Status"],
      ...rows.map((row) => [
        row.documentNumber ?? "Draft",
        row.documentType,
        row.party?.name ?? "",
        row.project?.name ?? "",
        row.subject ?? "",
        row.documentDate ? row.documentDate.slice(0, 10) : "",
        row.totalAmount ?? "",
        row.status,
      ]),
    ]
      .map((line) => line.map(quote).join(","))
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${businessName.toLowerCase().replace(/\s+/g, "-")}-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleEditDraft(doc: AdminDocument) {
    const res = await fetch(`/api/v1/documents/${doc.id}`);
    if (!res.ok) {
      setToast("Could not load this draft.");
      return;
    }
    const fullDoc = await res.json();
    setEditingDoc(fullDoc);
    setFormOpen(true);
  }

  async function handleIssue(doc: AdminDocument) {
    if (
      !window.confirm(
        `Issue this ${doc.documentType.replaceAll("_", " ").toLowerCase()}? An official document number will be assigned and it can no longer be edited.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/v1/documents/${doc.id}/issue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      setToast(result.error ?? "Unable to issue document.");
      return;
    }
    setToast(`Issued as ${result.documentNumber}.`);
    void fetchDocuments();
  }

  async function handleDuplicate(doc: AdminDocument) {
    const res = await fetch(`/api/v1/documents/${doc.id}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      setToast(result.error ?? "Unable to duplicate document.");
      return;
    }
    setToast("Draft duplicated successfully.");
    void fetchDocuments();
  }

  async function handleConvertToInvoice(doc: AdminDocument) {
    if (
      !window.confirm(
        `Create an editable Invoice draft from ${doc.documentNumber || "this Delivery Challan"}?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/v1/documents/${doc.id}/convert-to-invoice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      setToast(result.error ?? "Unable to convert challan to invoice.");
      return;
    }
    setToast("Invoice draft generated from Delivery Challan.");
    void fetchDocuments();
  }

  async function submitCancel(e: FormEvent) {
    e.preventDefault();
    if (!cancellingDoc) return;
    setCancelBusy(true);
    const res = await fetch(`/api/v1/documents/${cancellingDoc.id}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: cancelReason }),
    });
    const result = await res.json().catch(() => ({}));
    setCancelBusy(false);
    if (!res.ok) {
      setToast(result.error ?? "Unable to cancel document.");
      return;
    }
    setCancellingDoc(null);
    setCancelReason("");
    setToast("Document cancelled.");
    void fetchDocuments();
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>{businessName.toUpperCase()}</p>
          <h1>{mode === "reports" ? "Reports" : "Documents"}</h1>
          <p>
            {mode === "reports"
              ? "Filter document history by business, project, customer, type, and date."
              : "Create, edit drafts, issue official numbers, convert challans, and print."}
          </p>
        </div>
        {mode === "documents" && (
          <button
            className={styles.primaryButton}
            onClick={() => {
              setEditingDoc(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            New document
          </button>
        )}
      </div>

      {/* Filters */}
      <div className={styles.filterBar}>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">All document types</option>
          {DOCUMENT_TYPE_OPTIONS.map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ISSUED">Issued</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <select value={filterParty} onChange={(e) => setFilterParty(e.target.value)}>
          <option value="">All parties</option>
          {parties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={filterProject}
          onChange={(e) => setFilterProject(e.target.value)}
        >
          <option value="">All projects</option>
          {projects.map((pr) => (
            <option key={pr.id} value={pr.id}>
              {pr.name}
            </option>
          ))}
        </select>
        <label>
          From{" "}
          <input
            aria-label="From date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </label>
        <label>
          To{" "}
          <input
            aria-label="To date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </label>
        <button className={styles.secondaryButton} onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      {mode === "reports" && (
        <div className={styles.reportSummary}>
          <div>
            <span>Matching Records</span>
            <strong>{rows.length}</strong>
          </div>
          <div>
            <span>Issued</span>
            <strong>{reportMetrics.issuedCount}</strong>
          </div>
          <div>
            <span>Drafts</span>
            <strong>{reportMetrics.draftCount}</strong>
          </div>
          <div>
            <span>Cancelled</span>
            <strong>{reportMetrics.cancelledCount}</strong>
          </div>
          <div>
            <span>Issued Value</span>
            <strong>{formatMoney(reportMetrics.issuedTotal)}</strong>
          </div>
        </div>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h2>{mode === "reports" ? "Document report" : "Documents list"}</h2>
            <p>
              {rows.length} {rows.length === 1 ? "record" : "records"} in{" "}
              {businessName}
            </p>
          </div>
          <label className={styles.tableSearch}>
            <Search size={15} />
            <input
              placeholder="Search number, subject, party…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        {loading && !rows.length ? (
          <div className={styles.empty}>Loading documents…</div>
        ) : (
          <DocumentTable
            rows={pagedRows}
            onView={(doc) => setViewingDocId(doc.id)}
            onEdit={(doc) => void handleEditDraft(doc)}
            onIssue={(doc) => void handleIssue(doc)}
            onDuplicate={(doc) => void handleDuplicate(doc)}
            onCancel={(doc) => {
              setCancellingDoc(doc);
              setCancelReason("");
            }}
            onConvertToInvoice={(doc) => void handleConvertToInvoice(doc)}
          />
        )}

        {totalPages > 1 && (
          <div className={styles.paginationBar}>
            <span>
              Page {page} of {totalPages}
            </span>
            <div>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <p role="status" className={styles.toast}>
          {toast}
        </p>
      )}

      {formOpen && (
        <DocumentFormModal
          businessId={businessId}
          businessName={businessName}
          editingDocument={editingDoc}
          parties={parties}
          projects={projects}
          products={products}
          templates={templates}
          onClose={() => {
            setFormOpen(false);
            setEditingDoc(null);
          }}
          onSaved={(msg) => {
            setFormOpen(false);
            setEditingDoc(null);
            setToast(msg);
            void fetchDocuments();
          }}
        />
      )}

      {viewingDocId && (
        <DocumentDetailModal
          documentId={viewingDocId}
          onClose={() => setViewingDocId(null)}
        />
      )}

      {cancellingDoc && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCancellingDoc(null);
          }}
        >
          <form className={styles.modal} onSubmit={submitCancel}>
            <div className={styles.modalHeading}>
              <div>
                <h2>Cancel {cancellingDoc.documentNumber || "Document"}</h2>
                <p>
                  Cancelled documents are preserved in history and cannot be
                  deleted.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancellingDoc(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.field} style={{ gridColumn: "1 / -1" }}>
                <span>Cancellation Reason (min 3 characters) *</span>
                <input
                  required
                  minLength={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Client revised item quantities"
                />
              </label>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setCancellingDoc(null)}
                >
                  Keep Document
                </button>
                <button
                  disabled={cancelBusy}
                  className={styles.primaryButton}
                  style={{ background: "#b42318", borderColor: "#b42318" }}
                >
                  {cancelBusy ? "Cancelling…" : "Confirm Cancellation"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
