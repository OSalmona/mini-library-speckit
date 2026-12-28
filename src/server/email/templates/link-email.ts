import "server-only";
import { createTranslator } from "next-intl";
import { type AppLocale, localeDirection } from "@/i18n/routing";
import ar from "../../../../messages/ar.json";
import en from "../../../../messages/en.json";

const catalogues = { ar, en };

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** An email whose purpose is one link: subject, HTML and plain text (T600-R3). */
export function linkEmail(type: "verifyEmail" | "resetPassword", locale: AppLocale, url: string) {
  const translate = createTranslator({ locale, messages: catalogues[locale] });
  const text = (key: "subject" | "intro" | "action" | "expiry" | "ignore") =>
    translate(`Emails.${type}.${key}`);
  const paragraph = (content: string) => `<p>${escapeHtml(content)}</p>`;
  const href = escapeHtml(url);

  return {
    subject: text("subject"),
    text: [text("intro"), url, text("expiry"), text("ignore"), translate("App.name")].join("\n\n"),
    html: `<!doctype html>
<html lang="${locale}" dir="${localeDirection[locale]}">
<head><meta charset="utf-8"><title>${escapeHtml(text("subject"))}</title></head>
<body style="margin:0;padding:24px;background:#ffffff;color:#1c1917;font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.6">
<h1 style="font-size:22px">${escapeHtml(text("subject"))}</h1>
${paragraph(text("intro"))}
<p><a href="${href}" style="display:inline-block;padding:10px 20px;border-radius:6px;background:#0f766e;color:#ffffff;text-decoration:none">${escapeHtml(text("action"))}</a></p>
${paragraph(text("expiry"))}
${paragraph(text("ignore"))}
<p style="color:#57534e">${escapeHtml(translate("App.name"))}</p>
</body>
</html>`,
  };
}
