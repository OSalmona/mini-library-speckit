"use client";

import { useTranslations } from "next-intl";
import { type ComponentProps, useId } from "react";
import { Input } from "./input";
import { Label } from "./label";
import { Textarea } from "./textarea";

type FormFieldProps = Omit<ComponentProps<typeof Input>, "id" | "name"> & {
  name: string;
  label: string;
  hint?: string;
  /** Makes it a multi-line field with this many lines. */
  rows?: number;
  /** Message keys, as Server Actions return them (T800-R5). */
  errors?: string[];
};

/** A labelled input. Screen readers read its hint and errors with it. */
export function FormField({ label, hint, rows, errors = [], ...input }: FormFieldProps) {
  const t = useTranslations();
  const id = useId();
  const invalid = errors.length > 0;
  const describedBy = [hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean);
  const control = {
    id,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy.join(" ") || undefined,
    ...input,
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {rows ? (
        <Textarea {...(control as ComponentProps<typeof Textarea>)} rows={rows} />
      ) : (
        <Input {...control} />
      )}
      {invalid && (
        <div id={`${id}-error`} className="text-sm text-destructive">
          {errors.map((key) => (
            <p key={key}>{t(key as Parameters<typeof t>[0])}</p>
          ))}
        </div>
      )}
    </div>
  );
}
