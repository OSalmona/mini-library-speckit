import { z } from "zod";
import { toWesternDigits } from "@/lib/digits";
import { navigationFields } from "./locale";

const REQUIRED = { error: "validation.required" };

/** Digits typed in either script, with or without spaces and dashes (P001-FR06). */
const numberField = (pattern: RegExp, error: string) =>
  z
    .string(REQUIRED)
    .transform((value) => toWesternDigits(value).replace(/[\s\p{Pd}]/gu, ""))
    .pipe(z.string().min(1, { ...REQUIRED, abort: true }).regex(pattern, { error }));

/** The shared rules for account fields (specs/002 data-model.md, Input rules). */
export const nameField = z
  .string(REQUIRED)
  .trim()
  .min(1, REQUIRED)
  .max(100, { error: "validation.name.tooLong" });

export const emailField = z
  .string(REQUIRED)
  .trim()
  .toLowerCase()
  .min(1, { ...REQUIRED, abort: true })
  .max(254, { error: "validation.email.invalid", abort: true })
  .pipe(z.email({ error: "validation.email.invalid" }));

export const phoneField = numberField(/^01[0125]\d{8}$/, "validation.phone.invalid"); // P002-D12
export const nationalIdField = numberField(/^\d{14}$/, "validation.nationalId.invalid"); // P002-D7

/** Used exactly as typed: never trimmed, and its digits are never converted. */
export const newPasswordField = z
  .string(REQUIRED)
  .min(1, { ...REQUIRED, abort: true })
  .max(128, { error: "validation.password.tooLong", abort: true })
  // At least 8 characters, with a letter and a digit of any script (P002-D8).
  .regex(/^(?=[^]*\p{L})(?=[^]*\p{Nd})[^]{8,}$/u, { error: "validation.password.weak" });

/** The shape of a link's token. Whether it is valid is for the service to say. */
export const linkToken = z.string().min(1).max(2048);

const confirmPassword = z.string(REQUIRED).min(1, REQUIRED);

const passwordsMatch = (form: { password: string; confirmPassword: string }) =>
  form.password === form.confirmPassword;
const mismatch = {
  path: ["confirmPassword"],
  error: "validation.password.mismatch",
  // Checked even when another field is invalid, so all errors show at once.
  when: ({ value }: { value: unknown }) =>
    Boolean((value as { confirmPassword?: string }).confirmPassword),
};

export const registerSchema = z
  .object({
    name: nameField,
    email: emailField,
    phone: phoneField,
    nationalId: nationalIdField,
    password: newPasswordField,
    confirmPassword,
    ...navigationFields,
  })
  .refine(passwordsMatch, mismatch);

/** Checks no more than it must: any other problem gets the generic message. */
export const loginSchema = z.object({
  email: z.string(REQUIRED).trim().toLowerCase().min(1, REQUIRED),
  password: z.string(REQUIRED).min(1, REQUIRED).max(128, { error: "validation.password.tooLong" }),
  ...navigationFields,
});

export const requestPasswordResetSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({ password: newPasswordField, confirmPassword })
  .refine(passwordsMatch, mismatch);
