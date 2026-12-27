import { expect, test } from "vitest";
import { z } from "zod";
import { toFieldErrors } from "@/lib/schemas/errors";

test("groups message keys by field, in order", () => {
  const schema = z
    .object({
      name: z.string().min(3, "too.short").regex(/^a/, "wrong.start"),
      address: z.object({ city: z.string({ error: "required" }) }),
    })
    .refine(() => false, { error: "form.invalid", when: () => true });

  const result = schema.safeParse({ name: "b", address: {} });
  expect(toFieldErrors(result.error!)).toEqual({
    name: ["too.short", "wrong.start"],
    "address.city": ["required"],
    _form: ["form.invalid"],
  });
});
