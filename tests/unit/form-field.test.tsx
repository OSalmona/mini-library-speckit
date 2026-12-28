import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { FormField } from "@/components/ui/form-field";
import ar from "../../messages/ar.json";

const render = (errors?: string[]) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="ar" messages={ar}>
      <FormField name="email" label="Email" hint="Hint" errors={errors} defaultValue="mona" />
    </NextIntlClientProvider>,
  );

test("links the label, hint and translated errors to the input", () => {
  const html = render(["validation.email.invalid"]);
  const id = /<input[^>]* id="([^"]+)"/.exec(html)?.[1];
  expect(html).toContain(`for="${id}"`);
  expect(html).toContain(`aria-describedby="${id}-hint ${id}-error"`);
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain('value="mona"');
  expect(html).toContain(ar.validation.email.invalid);
});

test("isn't marked invalid without errors", () => {
  expect(render()).not.toMatch(/ aria-invalid=|-error"/);
});

test("shows a multi-line field with the same links", () => {
  const html = renderToStaticMarkup(
    <NextIntlClientProvider locale="ar" messages={ar}>
      <FormField name="authors" label="Authors" hint="Hint" rows={3} defaultValue={"a\nb"} />
    </NextIntlClientProvider>,
  );
  const id = /<textarea[^>]* id="([^"]+)"/.exec(html)?.[1];
  expect(html).toContain(`for="${id}"`);
  expect(html).toContain(`aria-describedby="${id}-hint"`);
  expect(html).toMatch(/rows="3"[^>]*>a\nb<\/textarea>/);
});
