import type { z } from "zod";
import type { FieldErrors } from "@/lib/action-result";

/** Groups validation errors by field. Errors without a field go under `_form`. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const result = new Map<string, string[]>();
  for (const issue of error.issues) {
    const field = issue.path.map(String).join(".") || "_form";
    result.set(field, [...(result.get(field) ?? []), issue.message]);
  }
  return Object.fromEntries(result);
}
