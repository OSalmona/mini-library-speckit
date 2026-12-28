import { describe, expect, test } from "vitest";
import { setLocaleSchema } from "@/lib/schemas/locale";

describe("locale", () => {
  test.each(["ar", "en"])("accepts %s", (locale) => {
    expect(setLocaleSchema.safeParse({ locale, returnTo: "/" }).success).toBe(true);
  });

  test.each(["fr", "", "AR", undefined])("rejects %j with a message key", (locale) => {
    const result = setLocaleSchema.safeParse({ locale, returnTo: "/" });
    expect(result.error?.issues[0]?.message).toBe("validation.locale.invalid");
  });
});

describe("returnTo", () => {
  test.each(["/", "/ar", "/ar/books?q=%20x&page=2"])("keeps %j", (returnTo) => {
    expect(setLocaleSchema.parse({ locale: "en", returnTo }).returnTo).toBe(returnTo);
  });

  test.each([
    "//evil.example",
    "https://evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "books",
    "",
    undefined,
    `/${"a".repeat(3000)}`,
  ])("replaces %j with the home page", (returnTo) => {
    expect(setLocaleSchema.parse({ locale: "en", returnTo }).returnTo).toBe("/");
  });
});
