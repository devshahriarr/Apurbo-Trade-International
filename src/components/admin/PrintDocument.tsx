"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import type { DocumentType, DocumentStatus } from "@prisma/client";
import styles from "./print.module.css";
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";
import type { TemplateConfig } from "./types";

type PrintData = {
  id: string;
  documentType: DocumentType;
  documentNumber: string | null;
  documentDate: string;
  validUntil: string | null;
  status: DocumentStatus;
  subject: string | null;
  referenceNumber: string | null;
  notes: string | null;
  terms: string | null;
  subtotal: string | null;
  discountAmount: string | null;
  taxAmount: string | null;
  totalAmount: string | null;
  amountInWords: string | null;
  customFields: Record<string, unknown>;
  businessSnapshot: {
    name?: string;
    nameBn?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    footerText?: string;
    logo?: string;
    currency?: string;
  };
  partySnapshot: {
    name?: string;
    companyName?: string;
    contactPerson?: string;
    address?: string;
    phone?: string;
    email?: string;
    taxId?: string;
  } | null;
  project?: {
    name?: string;
    tenderNumber?: string | null;
    workOrderNumber?: string | null;
  } | null;
  items: {
    description: string;
    quantity: string;
    unit: string | null;
    rate: string | null;
    amount: string | null;
    remarks: string | null;
  }[];
  template: {
    designVariant: string;
    pageSize: string;
    config?: TemplateConfig;
  } | null;
};

const CUSTOM_FIELD_LABELS: Record<string, string> = {
  vehicleNumber: "Vehicle No.",
  driverName: "Driver Name",
  deliveryAddress: "Delivery Address",
  paymentMethod: "Payment Method",
  paymentReference: "Payment Ref.",
  purpose: "Purpose",
  receivedBy: "Received By",
  deliveryTerms: "Delivery Terms",
  paymentTerms: "Payment Terms",
  expectedDeliveryDate: "Expected Delivery",
  workDescription: "Work Description",
  location: "Site Location",
  deadline: "Deadline",
};

const money = (value: string | null | undefined, currency = "BDT") => {
  if (value == null || value === "") return "—";
  const prefix = currency === "BDT" ? "৳" : `${currency} `;
  return `${prefix} ${Number(value).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function PrintDocument({ data }: { data: PrintData }) {
  const tplConfig = (data.template?.config ?? {}) as TemplateConfig;

  const [variant, setVariant] = useState<"MODERN" | "ORIGINAL">(
    data.template?.designVariant === "ORIGINAL" ? "ORIGINAL" : "MODERN"
  );
  const [copies, setCopies] = useState<number>(
    tplConfig.copiesPerPage === 2 ? 2 : 1
  );

  const business = data.businessSnapshot;
  const currency = business.currency || "BDT";
  const docConfig = DOCUMENT_TYPE_CONFIG[data.documentType];

  const pageSize = ["A4", "A5", "LETTER"].includes(
    (data.template?.pageSize ?? "").toUpperCase()
  )
    ? data.template!.pageSize
    : "A4";
  const orientation =
    copies === 2 ? "landscape" : tplConfig.orientation ?? "portrait";

  const showLogo = tplConfig.showLogo ?? true;
  const showHeader = tplConfig.showHeader ?? true;
  const showFooter = tplConfig.showFooter ?? true;
  const showRemarksCol = tplConfig.showRemarksColumn ?? false;
  const hasRates = data.items.some((item) => item.rate != null);
  const showRates =
    hasRates && (tplConfig.showRateColumns ?? (docConfig.requiresLineItemRates || hasRates));

  const totalQuantity = data.items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

  const primarySig =
    tplConfig.primarySignatureLabel?.trim() || docConfig.signatures[0];
  const secondarySig =
    tplConfig.secondarySignatureLabel?.trim() || docConfig.signatures[1];

  const docTitle =
    data.documentType === "OTHER" && data.customFields?.title
      ? String(data.customFields.title).toUpperCase()
      : docConfig.label.toUpperCase();

  const customFieldEntries = Object.entries(data.customFields ?? {}).filter(
    ([key, value]) =>
      key !== "title" &&
      key !== "sourceChallanId" &&
      key !== "sourceChallanNumber" &&
      value != null &&
      value !== ""
  );

  const copyLabels = copies === 2 ? ["OFFICE COPY", "CUSTOMER COPY"] : [null];

  return (
    <main
      className={`${styles.page} ${variant === "MODERN" ? styles.modern : styles.original} ${copies === 2 ? styles.twoUpPage : ""}`}
    >
      <style>{`@page { size: ${pageSize} ${orientation}; margin: ${copies === 2 ? "8mm" : "12mm"}; }`}</style>

      <div className={styles.toolbar}>
        <Link href="/admin/documents">← Back to documents</Link>
        <div className={styles.toolbarControls}>
          <select
            aria-label="Design layout"
            value={variant}
            onChange={(e) =>
              setVariant(e.target.value as "MODERN" | "ORIGINAL")
            }
          >
            <option value="MODERN">Modern Layout</option>
            <option value="ORIGINAL">Original Form Layout</option>
          </select>
          <select
            aria-label="Copies per page"
            value={copies}
            onChange={(e) => setCopies(Number(e.target.value))}
          >
            <option value={1}>1 Copy / Page</option>
            <option value={2}>2 Copies Side-by-Side</option>
          </select>
          <button onClick={() => window.print()}>
            <Printer size={15} />
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className={copies === 2 ? styles.twoUpGrid : styles.singleWrap}>
        {copyLabels.map((copyLabel, copyIdx) => (
          <article className={styles.sheet} key={copyIdx}>
            {data.status === "CANCELLED" && (
              <div className={styles.cancelStamp}>CANCELLED</div>
            )}
            {data.status === "DRAFT" && (
              <div className={styles.draftWatermark}>DRAFT</div>
            )}
            {tplConfig.watermarkText && data.status === "ISSUED" && (
              <div className={styles.customWatermark}>
                {tplConfig.watermarkText}
              </div>
            )}

            {copyLabel && <div className={styles.copyBadge}>{copyLabel}</div>}

            {showHeader && (
              <header className={styles.header}>
                {showLogo && business.logo && (
                  <Image
                    src={business.logo}
                    alt="Business logo"
                    width={64}
                    height={64}
                    unoptimized
                  />
                )}
                <div>
                  <h1>{business.name}</h1>
                  {business.nameBn && <p lang="bn">{business.nameBn}</p>}
                  {business.address && <span>{business.address}</span>}
                  <span>
                    {business.phone}
                    {business.email ? ` · ${business.email}` : ""}
                    {business.website ? ` · ${business.website}` : ""}
                  </span>
                </div>
              </header>
            )}

            <div className={styles.titleRow}>
              <h2>{docTitle}</h2>
              <div>
                <strong>{data.documentNumber ?? "DRAFT"}</strong>
                <span>
                  Date: {new Date(data.documentDate).toLocaleDateString("en-GB")}
                </span>
                {data.validUntil && (
                  <span>
                    Valid until:{" "}
                    {new Date(data.validUntil).toLocaleDateString("en-GB")}
                  </span>
                )}
              </div>
            </div>

            <section className={styles.party}>
              <div>
                <small>{docConfig.partyLabel.toUpperCase()}</small>
                <strong>
                  {data.partySnapshot?.companyName ||
                    data.partySnapshot?.name ||
                    "—"}
                </strong>
                {data.partySnapshot?.companyName && data.partySnapshot?.name && (
                  <span>Attn: {data.partySnapshot.name}</span>
                )}
                {data.partySnapshot?.address && (
                  <span>{data.partySnapshot.address}</span>
                )}
                {data.partySnapshot?.phone && (
                  <span>Phone: {data.partySnapshot.phone}</span>
                )}
                {data.partySnapshot?.taxId && (
                  <span>BIN/TIN: {data.partySnapshot.taxId}</span>
                )}
              </div>
              <div>
                <small>REFERENCE / PROJECT</small>
                <strong>
                  {data.referenceNumber || data.subject || "—"}
                </strong>
                {data.subject && data.referenceNumber && (
                  <span>{data.subject}</span>
                )}
                {data.project?.name && (
                  <span>
                    Project: {data.project.name}
                    {data.project.workOrderNumber
                      ? ` (WO: ${data.project.workOrderNumber})`
                      : ""}
                  </span>
                )}
              </div>
            </section>

            {/* Money Receipt Dedicated Block */}
            {data.documentType === "MONEY_RECEIPT" && (
              <section className={styles.receiptBox}>
                <div>
                  <span>Amount Received</span>
                  <strong>{money(data.totalAmount, currency)}</strong>
                </div>
                {data.amountInWords && (
                  <p>
                    <strong>In Words:</strong> {data.amountInWords}
                  </p>
                )}
              </section>
            )}

            {/* Line Items Table */}
            {data.items.length > 0 && (
              <table className={styles.items}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Description</th>
                    <th>Quantity</th>
                    {showRemarksCol && <th>Remarks</th>}
                    {showRates && (
                      <>
                        <th style={{ textAlign: "right" }}>Rate</th>
                        <th style={{ textAlign: "right" }}>Amount</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>
                        {item.description}
                        {!showRemarksCol && item.remarks && (
                          <small>{item.remarks}</small>
                        )}
                      </td>
                      <td>
                        {Number(item.quantity).toLocaleString("en-BD")}{" "}
                        {item.unit ?? ""}
                      </td>
                      {showRemarksCol && <td>{item.remarks || "—"}</td>}
                      {showRates && (
                        <>
                          <td style={{ textAlign: "right" }}>
                            {money(item.rate, currency)}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {money(item.amount, currency)}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                  {data.documentType === "DELIVERY_CHALLAN" && (
                    <tr className={styles.totalQtyRow}>
                      <td colSpan={2}>
                        <strong>Total Quantity</strong>
                      </td>
                      <td colSpan={showRates ? 3 : 1}>
                        <strong>
                          {totalQuantity.toLocaleString("en-BD")}{" "}
                          {data.items[0]?.unit ?? ""}
                        </strong>
                      </td>
                      {showRemarksCol && <td />}
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {/* Custom Fields */}
            {customFieldEntries.length > 0 && (
              <section className={styles.customDetails}>
                {customFieldEntries.map(([key, value]) => {
                  if (key === "amount" && data.documentType === "MONEY_RECEIPT") {
                    return null;
                  }
                  const label =
                    CUSTOM_FIELD_LABELS[key] ??
                    key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
                  return (
                    <p key={key}>
                      <strong>{label}:</strong>{" "}
                      {key === "amount"
                        ? money(String(value), currency)
                        : String(value)}
                    </p>
                  );
                })}
              </section>
            )}

            {/* Financial Totals */}
            {data.documentType !== "MONEY_RECEIPT" &&
              data.totalAmount != null && (
                <section className={styles.totals}>
                  <div>
                    <span>Subtotal</span>
                    <strong>{money(data.subtotal, currency)}</strong>
                  </div>
                  {Number(data.discountAmount) > 0 && (
                    <div>
                      <span>Discount</span>
                      <strong>− {money(data.discountAmount, currency)}</strong>
                    </div>
                  )}
                  {Number(data.taxAmount) > 0 && (
                    <div>
                      <span>Tax</span>
                      <strong>+ {money(data.taxAmount, currency)}</strong>
                    </div>
                  )}
                  <div className={styles.grand}>
                    <span>Total</span>
                    <strong>{money(data.totalAmount, currency)}</strong>
                  </div>
                </section>
              )}

            {data.documentType !== "MONEY_RECEIPT" && data.amountInWords && (
              <p className={styles.amountWords}>
                <strong>In words:</strong> {data.amountInWords}
              </p>
            )}

            {data.terms && (
              <section className={styles.notes}>
                <h3>Terms and Conditions</h3>
                <p>{data.terms}</p>
              </section>
            )}

            {data.notes && (
              <section className={styles.notes}>
                <h3>Notes</h3>
                <p>{data.notes}</p>
              </section>
            )}

            <footer className={styles.signatures}>
              <div>
                <span>{primarySig}</span>
              </div>
              <div>
                <span>{secondarySig}</span>
              </div>
            </footer>

            {showFooter && (
              <p className={styles.footer}>
                {business.footerText || `${business.name} · ${business.phone ?? ""}`}
              </p>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
