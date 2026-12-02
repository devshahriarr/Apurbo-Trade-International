import { DiscountType, DocumentType, Prisma } from "@prisma/client";
import { amountInWords } from "./amount-words";
import { DOCUMENT_TYPE_CONFIG } from "./document-config";

export interface DocumentLineInput {
  productId?: string | null;
  description: string;
  quantity: number | string | Prisma.Decimal;
  unit?: string | null;
  rate?: number | string | Prisma.Decimal | null;
  remarks?: string | null;
}

export interface CalculatedLineItem {
  productId: string | null;
  description: string;
  quantity: Prisma.Decimal;
  unit: string | null;
  rate: Prisma.Decimal | null;
  amount: Prisma.Decimal | null;
  remarks: string | null;
  sortOrder: number;
}

export interface CalculateTotalsInput {
  documentType: DocumentType;
  items: DocumentLineInput[];
  discountType?: DiscountType | null;
  discountValue?: number | string | Prisma.Decimal | null;
  taxRate?: number | string | Prisma.Decimal | null;
  customFields?: Record<string, unknown>;
}

export type CalculateTotalsResult =
  | {
      ok: true;
      subtotal: Prisma.Decimal | null;
      discountAmount: Prisma.Decimal | null;
      taxAmount: Prisma.Decimal | null;
      totalAmount: Prisma.Decimal | null;
      amountInWords: string | null;
      items: CalculatedLineItem[];
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Authoritative server-side Decimal calculation for all eight document types.
 */
export function calculateDocumentTotals(
  input: CalculateTotalsInput
): CalculateTotalsResult {
  const config = DOCUMENT_TYPE_CONFIG[input.documentType];
  const items = input.items ?? [];

  if (config.requiresLineItemRates && items.some((item) => item.rate == null)) {
    return {
      ok: false,
      error: "A rate is required for each financial line item",
    };
  }

  if (input.documentType === DocumentType.MONEY_RECEIPT) {
    const amountRaw = input.customFields?.amount;
    const amountNum = Number(amountRaw ?? 0);
    const purpose = String(input.customFields?.purpose ?? "").trim();

    if (!Number.isFinite(amountNum) || amountNum <= 0 || !purpose) {
      return {
        ok: false,
        error: "Money receipts require a positive amount and a purpose",
      };
    }

    const receiptTotal = new Prisma.Decimal(String(amountRaw)).toDecimalPlaces(2);
    return {
      ok: true,
      subtotal: null,
      discountAmount: null,
      taxAmount: null,
      totalAmount: receiptTotal,
      amountInWords: amountInWords(receiptTotal.toString()),
      items: mapLineItems(items),
    };
  }

  const mappedItems = mapLineItems(items);
  const hasAnyRatedItem = mappedItems.some((item) => item.amount !== null);
  const computeFinancials = config.requiresLineItemRates || hasAnyRatedItem;

  if (!computeFinancials) {
    return {
      ok: true,
      subtotal: null,
      discountAmount: null,
      taxAmount: null,
      totalAmount: null,
      amountInWords: null,
      items: mappedItems,
    };
  }

  const subtotal = mappedItems
    .reduce((sum, item) => sum.plus(item.amount ?? 0), new Prisma.Decimal(0))
    .toDecimalPlaces(2);

  const rawDiscountVal =
    input.discountValue != null && input.discountValue !== ""
      ? new Prisma.Decimal(input.discountValue)
      : null;

  const discount =
    rawDiscountVal && config.supportsDiscountAndTax
      ? input.discountType === DiscountType.PERCENTAGE
        ? subtotal.mul(rawDiscountVal).div(100)
        : rawDiscountVal
      : new Prisma.Decimal(0);

  const roundedDiscount = discount.toDecimalPlaces(2);
  if (roundedDiscount.greaterThan(subtotal)) {
    return { ok: false, error: "Discount cannot exceed subtotal" };
  }

  const rawTaxRate =
    input.taxRate != null && input.taxRate !== ""
      ? new Prisma.Decimal(input.taxRate)
      : new Prisma.Decimal(0);

  const tax = config.supportsDiscountAndTax
    ? subtotal.minus(roundedDiscount).mul(rawTaxRate).div(100).toDecimalPlaces(2)
    : new Prisma.Decimal(0);

  const total = subtotal.minus(roundedDiscount).plus(tax).toDecimalPlaces(2);

  return {
    ok: true,
    subtotal,
    discountAmount: roundedDiscount,
    taxAmount: tax,
    totalAmount: total,
    amountInWords: amountInWords(total.toString()),
    items: mappedItems,
  };
}

function mapLineItems(items: DocumentLineInput[]): CalculatedLineItem[] {
  return items.map((item, sortOrder) => {
    const quantity = new Prisma.Decimal(item.quantity);
    const rate =
      item.rate == null || item.rate === "" ? null : new Prisma.Decimal(item.rate);
    const amount = rate === null ? null : quantity.mul(rate).toDecimalPlaces(2);

    return {
      productId: item.productId || null,
      description: item.description.trim(),
      quantity,
      unit: item.unit?.trim() || null,
      rate,
      amount,
      remarks: item.remarks?.trim() || null,
      sortOrder,
    };
  });
}

