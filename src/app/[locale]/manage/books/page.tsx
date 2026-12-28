import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { BookSearch } from "@/components/books/book-search";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { bookListParams } from "@/lib/schemas/books";
import { listBooks } from "@/server/services/books";
import { requireLibrarian } from "@/server/session";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("ManageBooks"))("title") };
}

/** Where login comes back to: this page with the same search. */
function address(locale: string, { q, retired, page }: ReturnType<typeof bookListParams.parse>) {
  const query = new URLSearchParams({
    ...(q && { q }),
    ...(retired && { retired: "1" }),
    ...(page > 1 && { page: String(page) }),
  }).toString();
  return `/${locale}/manage/books${query && `?${query}`}`;
}

export default async function ManageBooksPage({ searchParams }: PageProps<"/[locale]/manage/books">) {
  const locale = await getLocale();
  const params = bookListParams.parse(await searchParams);
  const user = await requireLibrarian({ locale, returnTo: address(locale, params) });

  const { q, retired } = params;
  const { books, page, pageCount } = await listBooks(user, {
    search: q,
    includeRetired: retired,
    page: params.page,
  });
  const t = await getTranslations();
  const format = await getFormatter();
  const pageLink = (target: number) => ({
    pathname: "/manage/books",
    query: { ...(q && { q }), ...(retired && { retired: "1" }), page: String(target) },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">{t("ManageBooks.title")}</h1>
        <Link href="/manage/books/new" className={buttonVariants()}>
          {t("ManageBooks.add")}
        </Link>
      </div>
      <BookSearch q={q} retired={retired} />
      {books.length === 0 ? (
        <p>{q ? t("ManageBooks.noMatch") : t("ManageBooks.empty")}</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {books.map((book) => (
            <li key={book.id} className="flex flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-60 wrap-anywhere">
                <p>
                  <Link
                    href={`/manage/books/${book.id}`}
                    className="font-semibold underline underline-offset-4"
                  >
                    <bdi>{book.title}</bdi>
                  </Link>
                  {book.retired && (
                    <span className="ms-2 rounded-md border border-border bg-accent px-2 py-0.5 text-sm">
                      {t("ManageBooks.retired")}
                    </span>
                  )}
                </p>
                <ul className="flex flex-wrap gap-x-4">
                  {book.authors.map((author) => (
                    <li key={author} dir="auto">
                      {author}
                    </li>
                  ))}
                </ul>
              </div>
              <dl className="grid grid-cols-[auto_auto] content-start gap-x-4 text-sm">
                <dt className="text-muted-foreground">{t("BookFields.isbn")}</dt>
                <dd>
                  <bdi dir="ltr">{book.isbn}</bdi>
                </dd>
                <dt className="text-muted-foreground">{t("ManageBooks.copies")}</dt>
                <dd>{format.number(book.copies, "integer")}</dd>
                <dt className="text-muted-foreground">{t("ManageBooks.onLoan")}</dt>
                <dd>{format.number(book.onLoan, "integer")}</dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
      {pageCount > 1 && (
        <nav aria-label={t("ManageBooks.pages")} className="flex flex-wrap items-center gap-4">
          {page > 1 && (
            <Link href={pageLink(page - 1)} className={buttonVariants({ variant: "outline" })}>
              {t("ManageBooks.previous")}
            </Link>
          )}
          <span>{t("ManageBooks.page", { page, total: pageCount })}</span>
          {page < pageCount && (
            <Link href={pageLink(page + 1)} className={buttonVariants({ variant: "outline" })}>
              {t("ManageBooks.next")}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
