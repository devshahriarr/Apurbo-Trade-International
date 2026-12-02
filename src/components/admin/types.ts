import type {
  DesignVariant,
  DiscountType,
  DocumentStatus,
  DocumentType,
  PartyRole,
  PartyType,
  ProjectStatus,
  ProjectType,
} from "@prisma/client";

export interface AdminBusiness {
  id: string;
  name: string;
  nameBn: string | null;
  logo: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  footerText: string | null;
  currency: string;
  isActive: boolean;
}

export interface AdminParty {
  id: string;
  businessId: string;
  name: string;
  companyName: string | null;
  partyType: PartyType;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxId: string | null;
  notes: string | null;
  isActive: boolean;
}

export interface AdminProject {
  id: string;
  businessId: string;
  partyId: string | null;
  name: string;
  projectType: ProjectType;
  tenderNumber: string | null;
  tenderId: string | null;
  workOrderNumber: string | null;
  department: string | null;
  location: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  status: ProjectStatus;
  party?: { id?: string; name: string } | null;
}

export interface AdminProduct {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  sku: string | null;
  unit: string | null;
  defaultRate: string | number | null;
  isActive: boolean;
}

export interface TemplateConfig {
  showLogo?: boolean;
  showHeader?: boolean;
  showFooter?: boolean;
  watermarkText?: string;
  orientation?: "portrait" | "landscape";
  copiesPerPage?: number;
  primarySignatureLabel?: string;
  secondarySignatureLabel?: string;
  showRateColumns?: boolean;
  showRemarksColumn?: boolean;
}

export interface AdminTemplate {
  id: string;
  businessId: string;
  documentType: DocumentType;
  name: string;
  designVariant: DesignVariant;
  pageSize: string;
  isDefault: boolean;
  isActive: boolean;
  config: TemplateConfig;
}

export interface AdminDocumentItem {
  id?: string;
  productId: string | null;
  description: string;
  quantity: string | number;
  unit: string | null;
  rate: string | number | null;
  amount?: string | number | null;
  remarks: string | null;
  sortOrder?: number;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  details: Record<string, unknown>;
  createdAt: string;
  user?: { name: string; email?: string } | null;
  document?: { documentNumber: string | null; documentType: DocumentType } | null;
}

export interface AdminDocument {
  id: string;
  businessId: string;
  partyId: string | null;
  projectId: string | null;
  templateId: string | null;
  documentType: DocumentType;
  documentNumber: string | null;
  documentDate: string;
  validUntil: string | null;
  referenceNumber: string | null;
  subject: string | null;
  partyRole: PartyRole;
  businessSnapshot: Record<string, unknown>;
  partySnapshot: Record<string, unknown> | null;
  subtotal: string | number | null;
  discountType: DiscountType | null;
  discountValue: string | number | null;
  discountAmount: string | number | null;
  taxRate: string | number | null;
  taxAmount: string | number | null;
  totalAmount: string | number | null;
  amountInWords: string | null;
  notes: string | null;
  terms: string | null;
  customFields: Record<string, unknown>;
  status: DocumentStatus;
  issuedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  updatedAt?: string;
  party?: { id?: string; name: string; companyName?: string | null } | null;
  project?: { id?: string; name: string } | null;
  template?: AdminTemplate | null;
  items?: AdminDocumentItem[];
  auditLogs?: AdminAuditLog[];
  _count?: { items: number };
}

export interface AdminSequence {
  id: string | null;
  businessId: string;
  documentType: DocumentType;
  fiscalYear: string;
  prefix: string;
  lastNumber: number;
  padding: number;
}

export interface AdminSummary {
  documents: number;
  invoices: number;
  challans: number;
  projects: number;
  statusCounts: {
    draft: number;
    issued: number;
    cancelled: number;
  };
  issuedInvoiceTotal: string;
  recent: AdminDocument[];
  recentAudit: AdminAuditLog[];
}

export function formatMoney(
  value: string | number | null | undefined,
  currency = "BDT"
): string {
  if (value == null || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  const symbol = currency === "BDT" ? "৳" : `${currency} `;
  return `${symbol} ${num.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatEnumLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

