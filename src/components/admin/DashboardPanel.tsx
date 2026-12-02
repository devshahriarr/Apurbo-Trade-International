"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Boxes,
  FilePlus2,
  History,
  Users,
} from "lucide-react";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { useAdminBusiness } from "./AdminBusinessContext";
import DocumentTable from "./DocumentTable";
import DocumentDetailModal from "./DocumentDetailModal";
import {
  formatEnumLabel,
  formatMoney,
  type AdminDocument,
  type AdminSummary,
} from "./types";

const styles = { ...shellStyles, ...contentStyles };

export default function DashboardPanel() {
  const router = useRouter();
  const { id: businessId, name: businessName } = useAdminBusiness();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const loadSummary = useCallback(() => {
    if (!businessId) return;
    fetch(`/api/v1/reports/summary?businessId=${businessId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setSummary(data))
      .catch(() => setSummary(null));
  }, [businessId]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  async function quickAction(
    doc: AdminDocument,
    action: "issue" | "duplicate" | "cancel"
  ) {
    if (
      action === "issue" &&
      !window.confirm("Issue this draft and assign an official number?")
    ) {
      return;
    }
    const reason =
      action === "cancel"
        ? window.prompt("Reason for cancellation (min 3 characters)")
        : undefined;
    if (action === "cancel" && (!reason || reason.trim().length < 3)) return;

    const res = await fetch(`/api/v1/documents/${doc.id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: action === "cancel" ? JSON.stringify({ reason }) : "{}",
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      setToast(result.error ?? "Action failed.");
      return;
    }
    setToast(
      action === "issue"
        ? `Issued as ${result.documentNumber}.`
        : action === "cancel"
          ? "Document cancelled."
          : "Draft duplicated."
    );
    loadSummary();
  }

  const totalDocs = summary?.documents ?? 0;
  const draftPct =
    totalDocs > 0
      ? Math.round(((summary?.statusCounts?.draft ?? 0) / totalDocs) * 100)
      : 0;
  const issuedPct =
    totalDocs > 0
      ? Math.round(((summary?.statusCounts?.issued ?? 0) / totalDocs) * 100)
      : 0;

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>BUSINESS WORKSPACE</p>
          <h1>Good to have you back</h1>
          <p>Here is the latest activity for {businessName}.</p>
        </div>
        <Link className={styles.primaryButton} href="/admin/documents">
          <FilePlus2 size={16} />
          Create document
        </Link>
      </div>

      {/* KPI Cards */}
      <div className={styles.stats}>
        <article className={styles.statCard}>
          <div>
            <span>Total documents</span>
            <i style={{ background: "#315f8a" }}>▤</i>
          </div>
          <strong>{summary?.documents ?? "—"}</strong>
          <small>
            {summary?.statusCounts
              ? `${summary.statusCounts.issued} issued · ${summary.statusCounts.draft} drafts`
              : "All statuses"}
          </small>
        </article>

        <article className={styles.statCard}>
          <div>
            <span>Invoices</span>
            <i style={{ background: "#21826b" }}>↗</i>
          </div>
          <strong>{summary?.invoices ?? "—"}</strong>
          <small>
            {summary?.issuedInvoiceTotal
              ? `Issued total: ${formatMoney(summary.issuedInvoiceTotal)}`
              : "Across this business"}
          </small>
        </article>

        <article className={styles.statCard}>
          <div>
            <span>Delivery challans</span>
            <i style={{ background: "#c68738" }}>⇢</i>
          </div>
          <strong>{summary?.challans ?? "—"}</strong>
          <small>Across this business</small>
        </article>

        <article className={styles.statCard}>
          <div>
            <span>Projects</span>
            <i style={{ background: "#6559a8" }}>⌂</i>
          </div>
          <strong>{summary?.projects ?? "—"}</strong>
          <small>Tender and local</small>
        </article>
      </div>

      {/* Status Distribution Bar */}
      {totalDocs > 0 && summary?.statusCounts && (
        <div className={styles.statusBreakdown}>
          <div className={styles.statusBreakdownHead}>
            <strong>Document Status Mix</strong>
            <span>
              {summary.statusCounts.issued} Issued ({issuedPct}%) ·{" "}
              {summary.statusCounts.draft} Drafts ({draftPct}%) ·{" "}
              {summary.statusCounts.cancelled} Cancelled
            </span>
          </div>
          <div className={styles.statusTrack}>
            <div
              style={{ width: `${issuedPct}%`, background: "#2c7848" }}
              title={`Issued: ${summary.statusCounts.issued}`}
            />
            <div
              style={{ width: `${draftPct}%`, background: "#d49b28" }}
              title={`Drafts: ${summary.statusCounts.draft}`}
            />
          </div>
        </div>
      )}

      {/* Recent Documents */}
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h2>Recent documents</h2>
            <p>Your six most recently updated records.</p>
          </div>
          <Link href="/admin/documents">
            View all <ArrowUpRight size={14} />
          </Link>
        </div>
        <DocumentTable
          rows={summary?.recent ?? []}
          onView={(doc) => setViewingId(doc.id)}
          onEdit={() => {
            router.push("/admin/documents");
          }}
          onIssue={(doc) => void quickAction(doc, "issue")}
          onDuplicate={(doc) => void quickAction(doc, "duplicate")}
          onCancel={(doc) => void quickAction(doc, "cancel")}
        />
      </section>

      {/* Recent Audit Activity */}
      {summary?.recentAudit && summary.recentAudit.length > 0 && (
        <section className={styles.panel} style={{ marginTop: 18 }}>
          <div className={styles.panelHeading}>
            <div>
              <h2 style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <History size={15} />
                Recent audit activity
              </h2>
              <p>Latest actions logged for {businessName}.</p>
            </div>
            <Link href="/admin/reports">
              Reports <ArrowUpRight size={14} />
            </Link>
          </div>
          <div style={{ padding: "12px 18px" }}>
            <ul className={styles.auditList}>
              {summary.recentAudit.map((log) => (
                <li key={log.id}>
                  <div>
                    <strong>
                      {formatEnumLabel(log.action)}
                      {log.document?.documentNumber
                        ? ` · ${log.document.documentNumber}`
                        : ""}
                    </strong>
                    <span>
                      {log.user?.name ?? "System"} ·{" "}
                      {new Date(log.createdAt).toLocaleString("en-GB")}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Quick Links */}
      <section className={styles.quickLinks}>
        <Link href="/admin/documents" className={styles.quickCard}>
          <FilePlus2 />
          <span>
            <strong>Create a document</strong>
            <small>Invoice, challan, memo, and more</small>
          </span>
          <ArrowUpRight />
        </Link>
        <Link href="/admin/parties" className={styles.quickCard}>
          <Users />
          <span>
            <strong>Manage contacts</strong>
            <small>Keep customer information up to date</small>
          </span>
          <ArrowUpRight />
        </Link>
        <Link href="/admin/projects" className={styles.quickCard}>
          <Boxes />
          <span>
            <strong>Track a project</strong>
            <small>Tender and local project records</small>
          </span>
          <ArrowUpRight />
        </Link>
      </section>

      {toast && (
        <p role="status" className={styles.toast}>
          {toast}
        </p>
      )}

      {viewingId && (
        <DocumentDetailModal
          documentId={viewingId}
          onClose={() => setViewingId(null)}
        />
      )}
    </>
  );
}
