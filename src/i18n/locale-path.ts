import { type AppLocale, routing } from "./routing";

/** The supported locale that a path starts with, if any. */
export function localeFromPath(path: string | null): AppLocale | undefined {
  const first = path?.split(/[/?#]/)[1];
  return routing.locales.find((locale) => locale === first);
}

/** The same path in another language: `/ar/books?q=x` becomes `/en/books?q=x`. */
export function withLocale(path: string, locale: AppLocale): string {
  const current = localeFromPath(path);
  const rest = current ? path.slice(current.length + 1) : path;
  return `/${locale}${rest === "/" ? "" : rest}`;
}
