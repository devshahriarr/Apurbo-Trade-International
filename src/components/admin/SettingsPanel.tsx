"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Hash } from "lucide-react";
import shellStyles from "./admin.module.css";
import contentStyles from "./admin-content.module.css";
import { useAdminBusiness } from "./AdminBusinessContext";
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";
import type { AdminSequence } from "./types";

const styles = { ...shellStyles, ...contentStyles };

export default function SettingsPanel() {
  const { id: businessId, name: businessName } = useAdminBusiness();
  const [sequences, setSequences] = useState<AdminSequence[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingType, setSavingType] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const loadSequences = useCallback(async () => {
    if (!businessId) return;
    try {
      const res = await fetch(`/api/v1/sequences?businessId=${businessId}`);
      const data = res.ok ? await res.json() : [];
      setSequences(Array.isArray(data) ? data : []);
    } catch {
      setSequences([]);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    fetch(`/api/v1/sequences?businessId=${businessId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setSequences(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setSequences([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessId]);

  function updateLocal(
    docType: string,
    field: "prefix" | "lastNumber" | "padding",
    value: string
  ) {
    setSequences((prev) =>
      prev.map((seq) =>
        seq.documentType === docType
          ? {
              ...seq,
              [field]:
                field === "prefix" ? value : Math.max(0, Number(value) || 0),
            }
          : seq
      )
    );
  }

  async function saveSequence(seq: AdminSequence) {
    setSavingType(seq.documentType);
    const res = await fetch("/api/v1/sequences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId,
        documentType: seq.documentType,
        fiscalYear: seq.fiscalYear || "ALL",
        prefix: seq.prefix,
        lastNumber: seq.lastNumber,
        padding: seq.padding,
      }),
    });
    const result = await res.json().catch(() => ({}));
    setSavingType(null);
    if (!res.ok) {
      setToast(result.error ?? "Unable to save sequence.");
      return;
    }
    setToast(
      `Saved numbering format for ${DOCUMENT_TYPE_CONFIG[seq.documentType]?.label}.`
    );
    void loadSequences();
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>{businessName.toUpperCase()}</p>
          <h1>Settings</h1>
          <p>
            Configure independent document numbering sequences and workspace
            defaults.
          </p>
        </div>
      </div>

      {/* Document Numbering Sequences */}
      <section className={styles.panel} style={{ marginBottom: 18 }}>
        <div className={styles.panelHeading}>
          <div>
            <h2 style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Hash size={15} />
              Document Numbering Sequences
            </h2>
            <p>
              Customize prefixes, zero-padding, and current counter for{" "}
              {businessName}. Numbers are assigned atomically when issuing.
            </p>
          </div>
        </div>

        {loading && !sequences.length ? (
          <div className={styles.empty}>Loading sequences…</div>
        ) : (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Document Type</th>
                  <th>Prefix</th>
                  <th>Last Number</th>
                  <th>Padding</th>
                  <th>Next Preview</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {sequences.map((seq) => {
                  const nextNum = `${seq.prefix}-${String(seq.lastNumber + 1).padStart(seq.padding, "0")}`;
                  return (
                    <tr key={seq.documentType}>
                      <td>
                        <strong>
                          {DOCUMENT_TYPE_CONFIG[seq.documentType]?.label ??
                            seq.documentType}
                        </strong>
                      </td>
                      <td>
                        <input
                          aria-label={`${seq.documentType} prefix`}
                          className={styles.inlineInput}
                          value={seq.prefix}
                          onChange={(e) =>
                            updateLocal(
                              seq.documentType,
                              "prefix",
                              e.target.value
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`${seq.documentType} last number`}
                          type="number"
                          min={0}
                          className={styles.inlineInput}
                          style={{ width: 85 }}
                          value={seq.lastNumber}
                          onChange={(e) =>
                            updateLocal(
                              seq.documentType,
                              "lastNumber",
                              e.target.value
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`${seq.documentType} padding`}
                          type="number"
                          min={1}
                          max={8}
                          className={styles.inlineInput}
                          style={{ width: 65 }}
                          value={seq.padding}
                          onChange={(e) =>
                            updateLocal(
                              seq.documentType,
                              "padding",
                              e.target.value
                            )
                          }
                        />
                      </td>
                      <td>
                        <span className={styles.pill}>{nextNum}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.secondaryButton}
                          style={{ minHeight: 30, padding: "0 10px", fontSize: 11 }}
                          disabled={savingType === seq.documentType}
                          onClick={() => void saveSequence(seq)}
                        >
                          <Check size={13} />
                          {savingType === seq.documentType ? "Saving…" : "Save"}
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

      {/* Workspace Configuration Overview */}
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h2>Workspace Architecture &amp; Security</h2>
            <p>Core guarantees enforced across all businesses.</p>
          </div>
        </div>
        <div className={styles.settingsContent}>
          <ul>
            <li>
              <strong>Multi-Tenant Isolation:</strong> All parties, projects,
              products, templates, and documents are strictly scoped to the
              active business.
            </li>
            <li>
              <strong>Snapshot Immutability:</strong> Business details, client
              contacts, and line item rates are frozen into JSONB snapshots on
              creation/issuance.
            </li>
            <li>
              <strong>Server Calculations:</strong> Monetary math uses
              PostgreSQL/Prisma Decimal arithmetic with Taka/Paisa English words.
            </li>
            <li>
              <strong>Serial Numbering:</strong> Issued numbers are allocated
              inside serializable database transactions.
            </li>
          </ul>
          <p className={styles.formNote}>
            Note: Verify ATI&apos;s official street address in the{" "}
            <strong>Businesses</strong> tab before issuing production documents.
          </p>
        </div>
      </section>

      {toast && (
        <p role="status" className={styles.toast}>
          {toast}
        </p>
      )}
    </>
  );
}
