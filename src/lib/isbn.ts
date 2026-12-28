import { toWesternDigits } from "./digits";

/**
 * The 13 digits of a valid ISBN-10 or ISBN-13, or undefined. Both forms of one
 * ISBN give the same result, so the unique index catches duplicates (BR-08).
 */
export function toIsbn13(input: string): string | undefined {
  const text = toWesternDigits(input)
    .replace(/[\s\p{Pd}\p{Cf}]/gu, "")
    .toUpperCase();

  if (/^\d{9}[\dX]$/.test(text)) {
    const sum = [...text].reduce(
      (total, digit, index) => total + (digit === "X" ? 10 : Number(digit)) * (10 - index),
      0,
    );
    const start = `978${text.slice(0, 9)}`;
    return sum % 11 === 0 ? start + checkDigit(start) : undefined;
  }
  return /^97[89]\d{10}$/.test(text) && checkDigit(text.slice(0, 12)) === text[12]
    ? text
    : undefined;
}

function checkDigit(first12: string): string {
  const sum = [...first12].reduce(
    (total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1),
    0,
  );
  return String((10 - (sum % 10)) % 10);
}
