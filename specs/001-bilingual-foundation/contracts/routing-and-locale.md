# Contract: Routing and Locale

## Addresses

| Request | Remembered choice | Result |
|---------|-------------------|--------|
| `/` | None or invalid | Redirect to `/ar` |
| `/` | `en` | Redirect to `/en` |
| `/ar/…`, `/en/…` | Any | Served in the language of the address; cookie unchanged |
| `/books?q=x` (no locale) | None | Redirect to `/ar/books?q=x` |
| `/fr/books` (unsupported) | `en` | Redirect to `/en/fr/books`, then not-found in English |
| `/ar/unknown` | Any | Not-found page in Arabic, status 404 |

- Redirects are temporary (307), because the target depends on the cookie.
- `Accept-Language` is never read.
- The proxy skips `/_next/*` and `/favicon.ico`. Later phases extend this list if they add public files.

## Page document

| Locale | `<html lang>` | `<html dir>` |
|--------|---------------|--------------|
| `ar` | `ar` | `rtl` |
| `en` | `en` | `ltr` |

Every page has, in order: a skip link, a header (product name, navigation, language switcher) and one `<main>`. The current navigation item has `aria-current="page"`.

## `setLocaleAction(previous, formData)`: public action

Called through `useActionState` (T300-R9).

| Field | Rule |
|-------|------|
| `locale` | `ar` or `en` |
| `returnTo` | A path on this site, starting with a single `/`; no scheme, host, `//` or backslash |
| `scripted` | `1` when JavaScript is running; otherwise absent |

- **Valid**: sets `NEXT_LOCALE` and redirects to `returnTo` with its locale replaced. Path and query are kept.
- **Valid with `scripted`**: sets the cookie and returns `{ ok: true, data: { location } }`. The switcher then loads that address in full, because a redirect without a reload could drop `lang` and `dir` from `<html>`.
- **Invalid `returnTo`**: sets the cookie and redirects to the home page of the chosen language.
- **Invalid `locale`**: changes nothing and returns `{ ok: false, error: "validation", fieldErrors }`.

## Error pages

- `error.tsx` and `global-error.tsx` show translated text, a retry button and a home link.
- They never show the error's message or stack.
