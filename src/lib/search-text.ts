import { toWesternDigits } from "./digits";
import { toIsbn13 } from "./isbn";

// Vowel marks and Quranic signs, and the stroke that only stretches a word.
const ARABIC_MARKS = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;

/**
 * Makes spellings that readers see as the same equal (P003-D7). Used for what is
 * stored and for what is searched, so both always match (T200-R10).
 */
export function normaliseForSearch(text: string): string {
  return toWesternDigits(text.normalize("NFC").toLowerCase())
    .replace(ARABIC_MARKS, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\s\p{Cc}]+/gu, " ")
    .trim();
}

/** Normalises a search. An ISBN also loses its separators, as it is stored without them. */
export function toSearchTerm(input: string): string {
  const term = normaliseForSearch(input);
  const isbn = toIsbn13(term);
  if (isbn) return isbn;
  return /^[\d\s\p{Pd}]*\d[\d\s\p{Pd}]*$/u.test(term) ? term.replace(/\D/g, "") : term;
}
