"use client";

import Link from "next/link";
import {
  ArrowDownToLine,
  Copy,
  Eye,
  FilePlus2,
  Pencil,
  Printer,
  Send,
  X,
} from "lucide-react";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";
import { formatDate, formatMoney, type AdminDocument } from "./types";

const styles = { ...shellStyles, ...contentStyles };

interface DocumentTableProps {
  rows: AdminDocument[];
  onView: (doc: AdminDocument) => void;
  onEdit: (doc: AdminDocument) => void;
  onIssue: (doc: AdminDocument) => void;
  onDuplicate: (doc: AdminDocument) => void;
  onCancel: (doc: AdminDocument) => void;
  onConvertToInvoice?: (doc: AdminDocument) => void;
}

export default function DocumentTable({
  rows,
  onView,
  onEdit,
  onIssue,
  onDuplicate,
  onCancel,
  onConvertToInvoice,
}: DocumentTableProps) {
  if (!rows.length) {
    return (
      <div className={styles.empty}>
        <span>
          <ArrowDownToLine size={18} />
        </span>
        <p>No documents found. Create a draft to start your document history.</p>
      </div>
    );
  }

  return (
    <div className={styles.tableWrap}>
      <table>
        <thead>
          <tr>
            <th>Document</th>
            <th>Type</th>
            <th>Party</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Status</th>
            <th>
              <span className={styles.srOnly}>Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <strong>{row.documentNumber || "Draft"}</strong>
                <small className={styles.subCell}>
                  {row.subject || row.project?.name || "No subject"}
                </small>
              </td>
              <td>
                {DOCUMENT_TYPE_CONFIG[row.documentType]?.label ??
                  row.documentType}
              </td>
              <td>{row.party?.name ?? "—"}</td>
              <td>{formatDate(row.documentDate)}</td>
              <td>{formatMoney(row.totalAmount)}</td>
              <td>
                <span
                  className={`${styles.status} ${styles[row.status.toLowerCase()]}`}
                >
                  {row.status}
                </span>
              </td>
              <td className={styles.rowActions}>
                <button
                  onClick={() => onView(row)}
                  title="View snapshot & audit history"
                  aria-label="View details"
                >
                  <Eye size={14} />
                </button>
                {row.status === "DRAFT" && (
                  <>
                    <button
                      onClick={() => onEdit(row)}
                      title="Edit draft"
                      aria-label="Edit draft"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => onIssue(row)}
                      title="Issue document & assign number"
                      aria-label="Issue document"
                    >
                      <Send size={14} />
                    </button>
                  </>
                )}
                <button
                  onClick={() => onDuplicate(row)}
                  title="Duplicate as new draft"
                  aria-label="Duplicate document"
                >
                  <Copy size={14} />
                </button>
                {row.documentType === "DELIVERY_CHALLAN" &&
                  onConvertToInvoice && (
                    <button
                      onClick={() => onConvertToInvoice(row)}
                      title="Generate Invoice from Challan"
                      aria-label="Convert to invoice"
                    >
                      <FilePlus2 size={14} />
                    </button>
                  )}
                {row.status === "ISSUED" && (
                  <button
                    onClick={() => onCancel(row)}
                    title="Cancel issued document"
                    aria-label="Cancel document"
                  >
                    <X size={14} />
                  </button>
                )}
                <Link
                  href={`/admin/print/${row.id}`}
                  title="Print or save as PDF"
                  aria-label="Print document"
                >
                  <Printer size={14} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

