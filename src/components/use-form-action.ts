"use client";

import { useActionState, useEffect, useRef, useSyncExternalStore } from "react";
import type { FormResult } from "@/lib/action-result";

const noSubscription = () => () => {};

/**
 * Runs a form's Server Action and keeps what was typed when it fails.
 *
 * Without JavaScript the action redirects. With it, the form sends
 * `scripted=1`, and a `location` in the result is loaded in full, so <html>
 * gets the right `lang` and `dir` when login changes the language.
 */
export function useFormAction<T, Failure = unknown>(
  formAction: (
    previous: FormResult<T, Failure> | null,
    formData: FormData,
  ) => Promise<FormResult<T, Failure>>,
) {
  const [result, action, pending] = useActionState<FormResult<T, Failure> | null, FormData>(
    formAction,
    null,
  );
  // False in the server's HTML, so it is only sent when JavaScript runs.
  const scripted = useSyncExternalStore(noSubscription, () => true, () => false);
  const location = result?.ok ? locationIn(result.data) : undefined;

  useEffect(() => {
    if (location) window.location.assign(location);
  }, [location]);

  // Takes keyboard and screen reader users to the first problem.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (result && !result.ok) {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [result]);

  const failure = result && !result.ok ? result : undefined;
  return {
    formRef,
    action,
    // Stays true while the next page loads, so the form can't be sent twice.
    pending: pending || location !== undefined,
    scripted,
    result,
    /** The message key to show above the form. Field errors have their own place. */
    formError: failure && failure.error !== "validation" ? failure.error : undefined,
    /** `defaultValue` and `errors` for a FormField. */
    field: (name: string) => ({
      name,
      defaultValue: failure?.values?.[name],
      errors: failure?.fieldErrors?.[name],
    }),
  };
}

function locationIn(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null || !("location" in data)) return undefined;
  return typeof data.location === "string" ? data.location : undefined;
}
