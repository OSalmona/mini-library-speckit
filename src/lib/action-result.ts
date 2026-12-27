/** Field name to message keys, never sentences (T800-R5). */
export type FieldErrors = Record<string, string[]>;

/** What every Server Action returns (T300-R7). `error` is a message key. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: FieldErrors };
