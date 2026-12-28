import { describe, expect, test } from "vitest";
import {
  emailField,
  nameField,
  nationalIdField,
  newPasswordField,
  phoneField,
} from "@/lib/schemas/auth";

const messages = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message);

test.each([nameField, emailField, phoneField, nationalIdField, newPasswordField])(
  "requires every field",
  (field) => {
    expect(messages(field.safeParse(""))).toEqual(["validation.required"]);
    expect(messages(field.safeParse(undefined))).toEqual(["validation.required"]);
  },
);

test("name", () => {
  expect(nameField.parse("  منى Ali ")).toBe("منى Ali");
  expect(messages(nameField.safeParse("   "))).toEqual(["validation.required"]);
  expect(nameField.safeParse("a".repeat(100)).success).toBe(true);
  expect(messages(nameField.safeParse("a".repeat(101)))).toEqual(["validation.name.tooLong"]);
});

test("email", () => {
  expect(emailField.parse(" Mona@Example.COM ")).toBe("mona@example.com");
  for (const bad of ["mona", "mona@", "a b@example.com", `${"a".repeat(250)}@x.co`]) {
    expect(messages(emailField.safeParse(bad))).toEqual(["validation.email.invalid"]);
  }
});

describe("phone (BR-11)", () => {
  test.each(["01012345678", "٠١٠١٢٣٤٥٦٧٨", "010 1234-5678", "٠10 ١٢٣٤ 5678"])(
    "accepts %s",
    (phone) => expect(phoneField.parse(phone)).toBe("01012345678"),
  );
  test.each(["01312345678", "0101234567", "010123456789", "+201012345678", "0101234567a"])(
    "rejects %s",
    (phone) => expect(messages(phoneField.safeParse(phone))).toEqual(["validation.phone.invalid"]),
  );
});

describe("National ID (BR-10)", () => {
  test.each(["29001011234567", "٢٩٠٠١٠١١٢٣٤٥٦٧", "2900101 1234567"])("accepts %s", (id) =>
    expect(nationalIdField.parse(id)).toBe("29001011234567"),
  );
  // P002-AC4
  test.each(["2900101123456", "290010112345678", "2900101123456a"])("rejects %s", (id) =>
    expect(messages(nationalIdField.safeParse(id))).toEqual(["validation.nationalId.invalid"]),
  );
});

describe("new password (P002-D8)", () => {
  test.each(["passw0rd", "كلمةسر١٢", " pass w0rd ", `a1${"x".repeat(126)}`])(
    "keeps %j exactly as typed",
    (password) => expect(newPasswordField.parse(password)).toBe(password),
  );
  test.each(["passw0r", "password", "12345678"])("rejects %s", (password) =>
    expect(messages(newPasswordField.safeParse(password))).toEqual(["validation.password.weak"]),
  );
  test("rejects more than 128 characters", () => {
    expect(messages(newPasswordField.safeParse(`a1${"x".repeat(127)}`))).toEqual([
      "validation.password.tooLong",
    ]);
  });
});
