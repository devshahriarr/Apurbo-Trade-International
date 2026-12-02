"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History, Printer, X } from "lucide-react";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";
import {
  formatDate,
  formatEnumLabel,
  formatMoney,
  type AdminDocument,
} from "./types";

const styles = { ...shellStyles, ...contentStyles };

export default function DocumentDetailModal({
  documentId,
  onClose,
}: {
  documentId: string;
  onClose: () => void;
}) {
  const [doc, setDoc] = useState<AdminDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/documents/${documentId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load document details.");
        return res.json();
      })
      .then((data) => {
        if (active) {
          setDoc(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Load failed.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [documentId]);

  const typeLabel = doc
    ? DOCUMENT_TYPE_CONFIG[doc.documentType]?.label ?? doc.documentType
    : "Document";

  const partySnap = doc?.partySnapshot as {
    name?: string;
    companyName?: string;
    phone?: string;
    address?: string;
  } | null;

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
              {doc ? `${typeLabel} · ${doc.documentNumber || "DRAFT"}` : "Document Details"}
            </h2>
            <p>
              {doc
                ? `Status: ${doc.status} · Date: ${formatDate(doc.documentDate)}`
                : "Loading full snapshot & audit history…"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {doc && (
              <Link
                href={`/admin/print/${doc.id}`}
                className={styles.secondaryButton}
                style={{ minHeight: 32, padding: "0 10px", fontSize: 11 }}
              >
                <Printer size={14} />
                Print View
              </Link>
            )}
            <button type="button" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ padding: 20 }}>
          {loading && <div className={styles.empty}>Loading document…</div>}
          {error && <p className={styles.formError}>{error}</p>}
          {doc && (
            <div style={{ display: "grid", gap: 18 }}>
              {doc.status === "CANCELLED" && (
                <div className={styles.alertBanner}>
                  <strong>Document Cancelled</strong>
                  <span>
                    {doc.cancellationReason || "No cancellation reason recorded."}
                    {doc.cancelledAt ? ` (${formatDate(doc.cancelledAt)})` : ""}
                  </span>
                </div>
              )}

              <div className={styles.detailGrid}>
                <div>
                  <small>PARTY SNAPSHOT</small>
                  <strong>
                    {partySnap?.companyName || partySnap?.name || "No party linked"}
                  </strong>
                  {partySnap?.address && <p>{partySnap.address}</p>}
                  {partySnap?.phone && <p>{partySnap.phone}</p>}
                </div>
                <div>
                  <small>REFERENCE &amp; PROJECT</small>
                  <strong>{doc.subject || doc.referenceNumber || "—"}</strong>
                  {doc.project && <p>Project: {doc.project.name}</p>}
                  {doc.validUntil && <p>Valid until: {formatDate(doc.validUntil)}</p>}
                </div>
              </div>

              {doc.items && doc.items.length > 0 && (
                <div className={styles.tableWrap} style={{ border: "1px solid #edf0f4", borderRadius: 8 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Description</th>
                        <th>Qty</th>
                        <th>Rate</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doc.items.map((item, idx) => (
                        <tr key={item.id ?? idx}>
                          <td>{idx + 1}</td>
                          <td>
                            <strong>{item.description}</strong>
                            {item.remarks && (
                              <small className={styles.subCell}>{item.remarks}</small>
                            )}
                          </td>
                          <td>
                            {item.quantity} {item.unit || ""}
                          </td>
                          <td>{formatMoney(item.rate)}</td>
                          <td>{formatMoney(item.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {doc.totalAmount != null && (
                <div className={styles.previewBanner}>
                  <div>
                    {doc.subtotal != null && (
                      <span>
                        Subtotal: <strong>{formatMoney(doc.subtotal)}</strong>
                      </span>
                    )}
                    {Number(doc.discountAmount) > 0 && (
                      <span>
                        Discount: <strong>−{formatMoney(doc.discountAmount)}</strong>
                      </span>
                    )}
                    {Number(doc.taxAmount) > 0 && (
                      <span>
                        Tax: <strong>+{formatMoney(doc.taxAmount)}</strong>
                      </span>
                    )}
                    <span>
                      Grand Total: <strong>{formatMoney(doc.totalAmount)}</strong>
                    </span>
                  </div>
                  {doc.amountInWords && (
                    <small>In words: {doc.amountInWords}</small>
                  )}
                </div>
              )}

              {/* Audit Trail */}
              <div>
                <h3
                  style={{
                    fontSize: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    margin: "0 0 10px",
                    color: "#263547",
                  }}
                >
                  <History size={14} />
                  Audit History
                </h3>
                {!doc.auditLogs?.length ? (
                  <p style={{ fontSize: 11, color: "#8792a0" }}>
                    No audit entries recorded.
                  </p>
                ) : (
                  <ul className={styles.auditList}>
                    {doc.auditLogs.map((log) => (
                      <li key={log.id}>
                        <div>
                          <strong>{formatEnumLabel(log.action)}</strong>
                          <span>
                            {log.user?.name || "System"} ·{" "}
                            {new Date(log.createdAt).toLocaleString("en-GB")}
                          </span>
                        </div>
                        {log.details && Object.keys(log.details).length > 0 && (
                          <code>{JSON.stringify(log.details)}</code>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
