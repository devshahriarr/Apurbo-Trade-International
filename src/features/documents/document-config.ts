import { DocumentType, PartyRole } from "@prisma/client";

export type DocumentCustomFieldKey =
  | "title"
  | "amount"
  | "purpose"
  | "paymentMethod"
  | "paymentReference"
  | "receivedBy"
  | "vehicleNumber"
  | "driverName"
  | "deliveryTerms"
  | "paymentTerms"
  | "deliveryAddress"
  | "expectedDeliveryDate"
  | "workDescription"
  | "location"
  | "deadline";

export interface DocumentTypeConfig {
  type: DocumentType;
  label: string;
  prefix: string;
  partyLabel: string;
  defaultPartyRole: PartyRole;
  /** Whether line items require a numeric rate */
  requiresLineItemRates: boolean;
  /** Whether line items are used in this document type */
  supportsLineItems: boolean;
  /** Whether discount & tax fields apply */
  supportsDiscountAndTax: boolean;
  /** Whether validUntil date applies */
  supportsValidUntil: boolean;
  /** Whether referenceNumber applies */
  supportsReferenceNumber: boolean;
  /** Specific customFields shown in the editor & print view */
  customFields: DocumentCustomFieldKey[];
  /** Signature labels on the printed document */
  signatures: [string, string];
}

export const DOCUMENT_TYPE_CONFIG: Record<DocumentType, DocumentTypeConfig> = {
  INVOICE: {
    type: DocumentType.INVOICE,
    label: "Invoice",
    prefix: "INV",
    partyLabel: "Customer",
    defaultPartyRole: PartyRole.CUSTOMER,
    requiresLineItemRates: true,
    supportsLineItems: true,
    supportsDiscountAndTax: true,
    supportsValidUntil: false,
    supportsReferenceNumber: true,
    customFields: [],
    signatures: ["Receiver signature", "Authorized signature"],
  },
  DELIVERY_CHALLAN: {
    type: DocumentType.DELIVERY_CHALLAN,
    label: "Delivery Challan",
    prefix: "DC",
    partyLabel: "Customer / Receiver",
    defaultPartyRole: PartyRole.RECEIVER,
    requiresLineItemRates: false,
    supportsLineItems: true,
    supportsDiscountAndTax: false,
    supportsValidUntil: false,
    supportsReferenceNumber: true,
    customFields: ["vehicleNumber", "driverName", "deliveryAddress"],
    signatures: ["Receiver signature", "Authorized signature"],
  },
  CASH_MEMO: {
    type: DocumentType.CASH_MEMO,
    label: "Cash Memo",
    prefix: "CM",
    partyLabel: "Customer",
    defaultPartyRole: PartyRole.CUSTOMER,
    requiresLineItemRates: true,
    supportsLineItems: true,
    supportsDiscountAndTax: true,
    supportsValidUntil: false,
    supportsReferenceNumber: true,
    customFields: ["vehicleNumber"],
    signatures: ["Receiver signature", "Seller signature"],
  },
  MONEY_RECEIPT: {
    type: DocumentType.MONEY_RECEIPT,
    label: "Money Receipt",
    prefix: "MR",
    partyLabel: "Received From",
    defaultPartyRole: PartyRole.CUSTOMER,
    requiresLineItemRates: false,
    supportsLineItems: false,
    supportsDiscountAndTax: false,
    supportsValidUntil: false,
    supportsReferenceNumber: true,
    customFields: ["amount", "purpose", "paymentMethod", "paymentReference", "receivedBy"],
    signatures: ["Payer signature", "Authorized signature"],
  },
  QUOTATION: {
    type: DocumentType.QUOTATION,
    label: "Quotation",
    prefix: "QT",
    partyLabel: "Customer",
    defaultPartyRole: PartyRole.CUSTOMER,
    requiresLineItemRates: true,
    supportsLineItems: true,
    supportsDiscountAndTax: true,
    supportsValidUntil: true,
    supportsReferenceNumber: true,
    customFields: ["deliveryTerms"],
    signatures: ["Client acceptance", "Authorized signature"],
  },
  PURCHASE_ORDER: {
    type: DocumentType.PURCHASE_ORDER,
    label: "Purchase Order",
    prefix: "PO",
    partyLabel: "Supplier",
    defaultPartyRole: PartyRole.SUPPLIER,
    requiresLineItemRates: true,
    supportsLineItems: true,
    supportsDiscountAndTax: true,
    supportsValidUntil: false,
    supportsReferenceNumber: true,
    customFields: ["expectedDeliveryDate", "paymentTerms", "deliveryAddress"],
    signatures: ["Supplier acknowledgement", "Authorized signature"],
  },
  WORK_ORDER: {
    type: DocumentType.WORK_ORDER,
    label: "Work Order",
    prefix: "WO",
    partyLabel: "Issued To",
    defaultPartyRole: PartyRole.CONTRACTOR,
    requiresLineItemRates: false,
    supportsLineItems: true,
    supportsDiscountAndTax: false,
    supportsValidUntil: false,
    supportsReferenceNumber: true,
    customFields: ["workDescription", "location", "deadline"],
    signatures: ["Contractor signature", "Authorized signature"],
  },
  OTHER: {
    type: DocumentType.OTHER,
    label: "Other Document",
    prefix: "DOC",
    partyLabel: "Party",
    defaultPartyRole: PartyRole.OTHER,
    requiresLineItemRates: false,
    supportsLineItems: true,
    supportsDiscountAndTax: true,
    supportsValidUntil: true,
    supportsReferenceNumber: true,
    customFields: ["title", "location", "purpose"],
    signatures: ["Receiver signature", "Authorized signature"],
  },
};

export const DOCUMENT_TYPE_OPTIONS: [DocumentType, string][] = Object.values(
  DOCUMENT_TYPE_CONFIG
).map((cfg) => [cfg.type, cfg.label]);

