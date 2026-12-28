/** Field name to message keys, never sentences (T800-R5). */
export type FieldErrors = Record<string, string[]>;

/** What every Server Action returns (T300-R7). `error` is a message key. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

/**
 * A form's result. A failure also returns what was typed, so the form keeps it
 * without JavaScript too. Never put a password in `values` (P002-FR07).
 * `Failure` is anything else a failure tells the form.
 */
export type FormResult<T = undefined, Failure = unknown> =
  | Extract<ActionResult<T>, { ok: true }>
  | (Extract<ActionResult<T>, { ok: false }> & { values?: Record<string, string> } & Failure);
