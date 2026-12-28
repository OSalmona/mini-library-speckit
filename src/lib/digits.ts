/** Converts Arabic-Indic digits (٠-٩) to 0-9 and changes nothing else (T110-R12). */
export function toWesternDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (digit) =>
    String(digit.charCodeAt(0) - "٠".charCodeAt(0)),
  );
}
