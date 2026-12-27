import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import GlobalError from "@/app/global-error";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname }));
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font" });
  return { IBM_Plex_Sans: font, IBM_Plex_Sans_Arabic: font };
});

test.each([
  ["/en/books", 'lang="en" dir="ltr"', en.Error.title],
  ["/ar", 'lang="ar" dir="rtl"', ar.Error.title],
  ["/fr", 'lang="ar" dir="rtl"', ar.Error.title],
  [null, 'lang="ar" dir="rtl"', ar.Error.title],
])("at %j uses the right language and hides the error", (path, attributes, title) => {
  usePathname.mockReturnValue(path);
  const html = renderToStaticMarkup(
    <GlobalError error={new Error("secret-detail")} retry={() => {}} />,
  );
  expect(html).toContain(attributes);
  expect(html).toContain(title);
  expect(html).not.toContain("secret-detail");
});
