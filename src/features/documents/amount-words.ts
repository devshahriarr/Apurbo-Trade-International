const ones = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];

const tens = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
];

function convertUnderThousand(n: number): string {
  let str = "";
  if (n >= 100) {
    str += `${ones[Math.floor(n / 100)]} Hundred`;
    n %= 100;
    if (n > 0) str += " ";
  }
  if (n > 0) {
    if (n < 20) {
      str += ones[n];
    } else {
      str += tens[Math.floor(n / 10)];
      if (n % 10 > 0) {
        str += ` ${ones[n % 10]}`;
      }
    }
  }
  return str;
}

/**
 * Converts integer numbers into words using the South Asian numbering format
 * (Crore, Lakh, Thousand, Hundred) standard in Bangladesh commerce.
 */
function integerToBanglaWords(n: number): string {
  if (n === 0) return "Zero";

  const parts: string[] = [];

  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;

  const lakh = Math.floor(n / 100_000);
  n %= 100_000;

  const thousand = Math.floor(n / 1000);
  n %= 1000;

  const remainder = n;

  if (crore > 0) {
    parts.push(`${integerToBanglaWords(crore)} Crore`);
  }
  if (lakh > 0) {
    parts.push(`${convertUnderThousand(lakh)} Lakh`);
  }
  if (thousand > 0) {
    parts.push(`${convertUnderThousand(thousand)} Thousand`);
  }
  if (remainder > 0) {
    parts.push(convertUnderThousand(remainder));
  }

  return parts.join(" ");
}

/**
 * Returns currency amount formatted in words:
 * e.g., "Taka Thirty Thousand Six Hundred Only"
 * or "Taka One Lakh Twenty Thousand and Fifty Paisa Only"
 */
export function amountInWords(value: string | number): string {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 999_999_999_999.99) {
    return "";
  }

  const rounded = Math.round(amount * 100);
  const taka = Math.floor(rounded / 100);
  const paisa = rounded % 100;

  const takaWords = integerToBanglaWords(taka);
  const paisaWords = paisa > 0 ? convertUnderThousand(paisa) : "";

  if (paisa > 0) {
    return `Taka ${takaWords} and ${paisaWords} Paisa Only`;
  }
  return `Taka ${takaWords} Only`;
}
