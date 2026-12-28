import { z } from "zod";
import { toWesternDigits } from "@/lib/digits";
import { toIsbn13 } from "@/lib/isbn";

// The rules for each field are in specs/003 data-model.md, Input rules.

const REQUIRED = { error: "validation.required" };
const MAX_NAMES = 20;

/** Text from a form. PostgreSQL can't store the null character. */
const text = z.string(REQUIRED).transform((value) => value.replaceAll("\0", "").trim());

/** An optional field: empty means none. */
const optional = <T extends z.ZodType<unknown, string>>(schema: T) =>
  text.transform((value) => value || undefined).pipe(schema.optional());

/** One name per line. A repeated name is kept once, whatever its letter case. */
const names = text
  .transform((value) => {
    const lines = value
      .split(/[\r\n]+/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const keys = lines.map((line) => line.toLowerCase());
    return lines.filter((_, index) => keys.indexOf(keys[index]!) === index);
  })
  .refine((list) => list.every((name) => name.length <= 100), {
    error: "validation.names.tooLong",
  });

/** The calendar year in Cairo. */
const currentYear = () =>
  Number(new Intl.DateTimeFormat("en", { timeZone: "Africa/Cairo", year: "numeric" }).format());

const publicationYear = z
  .string()
  .transform((value) => (/^\d{4}$/.test(toWesternDigits(value)) ? Number(toWesternDigits(value)) : NaN))
  .refine((year) => year >= 1000 && year <= currentYear() + 1, {
    error: "validation.year.invalid",
  });

/** Only an https address, in the form that browsers use (P007-D8). */
const coverUrl = z.string().transform((value, context) => {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (url?.protocol === "https:" && url.href.length <= 2048) return url.href;
  context.addIssue({ code: "custom", message: "validation.coverUrl.invalid" });
  return z.NEVER;
});

const isbn = text.transform((value, context) => {
  const result = toIsbn13(value);
  if (result) return result;
  context.addIssue({
    code: "custom",
    message: value ? "validation.isbn.invalid" : "validation.required",
  });
  return z.NEVER;
});

export const idSchema = z.uuid();

const bookFields = {
  title: text.pipe(
    z.string().min(1, REQUIRED).max(300, { error: "validation.title.tooLong" }),
  ),
  authors: names
    .refine((list) => list.length > 0, REQUIRED)
    .refine((list) => list.length <= MAX_NAMES, { error: "validation.names.tooMany" }),
  isbn,
  categoryIds: z
    .array(z.uuid({ error: "validation.category.invalid" }))
    .transform((ids) => [...new Set(ids)]),
  newCategories: names,
  publicationYear: optional(publicationYear),
  description: text
    .transform((value) => value.replace(/\r\n?/g, "\n") || undefined)
    .pipe(z.string().max(5000, { error: "validation.description.tooLong" }).optional()),
  coverUrl: optional(coverUrl),
};

const copies = (min: number, error: string) =>
  text
    .transform((value) => (/^\d{1,3}$/.test(toWesternDigits(value)) ? Number(toWesternDigits(value)) : NaN))
    .refine((count) => count >= min && count <= 100, { error });

const fewEnoughCategories = (book: { categoryIds: string[]; newCategories: string[] }) =>
  book.categoryIds.length + book.newCategories.length <= MAX_NAMES;
const tooManyCategories = { path: ["newCategories"], error: "validation.names.tooMany" };

export const bookSchema = z.object(bookFields).refine(fewEnoughCategories, tooManyCategories);

export const createBookSchema = z
  .object({ ...bookFields, copies: copies(0, "validation.copies.first") })
  .refine(fewEnoughCategories, tooManyCategories);

export const copiesSchema = z.object({ copies: copies(1, "validation.copies.more") });

/** The list's address. Anything invalid means the default (T800-R4). */
export const bookListParams = z.object({
  q: z.string().trim().max(300).catch(""),
  retired: z.literal("1").optional().catch(undefined).transform((value) => value === "1"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type BookInput = z.infer<typeof bookSchema>;
export type CreateBookInput = z.infer<typeof createBookSchema>;
