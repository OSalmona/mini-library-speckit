import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AddCopiesForm } from "@/components/books/add-copies-form";
import { BookCover } from "@/components/books/book-cover";
import { BookStatus } from "@/components/books/book-status";
import { CopyList } from "@/components/books/copy-list";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { idSchema } from "@/lib/schemas/books";
import { getManagedBook } from "@/server/services/books";
import { requireLibrarian } from "@/server/session";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("ManageBooks"))("detailsTitle") };
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}

export default async function ManagedBookPage({
  params,
}: PageProps<"/[locale]/manage/books/[bookId]">) {
  const locale = await getLocale();
  const bookId = idSchema.safeParse((await params).bookId);
  if (!bookId.success) notFound();
  const user = await requireLibrarian({
    locale,
    returnTo: `/${locale}/manage/books/${bookId.data}`,
  });
  const book = await getManagedBook(user, bookId.data);
  if (!book) notFound();

  const t = await getTranslations();
  const format = await getFormatter();
  const names = (list: { id: string; name: string }[]) => (
    <ul>
      {list.map(({ id, name }) => (
        <li key={id}>
          <bdi>{name}</bdi>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-8">
      <Link href="/manage/books" className="self-start underline underline-offset-4">
        {t("ManageBooks.back")}
      </Link>
      <h1 className="text-3xl font-semibold wrap-anywhere">
        <bdi>{book.title}</bdi>
      </h1>
      {book.retired && (
        <p className="rounded-md border border-border bg-accent px-4 py-3">
          {t("ManageBooks.retiredNotice")}
        </p>
      )}
      <div className="flex flex-wrap gap-8">
        <BookCover url={book.coverUrl} />
        <div className="flex min-w-0 flex-1 basis-60 flex-col items-start gap-4">
          <dl className="flex flex-col gap-3">
            <Detail label={t("BookFields.authors")}>
              {names(book.authors.map((name) => ({ id: name, name })))}
            </Detail>
            <Detail label={t("BookFields.isbn")}>
              <bdi dir="ltr">{book.isbn}</bdi>
            </Detail>
            {book.categories.length > 0 && (
              <Detail label={t("BookFields.categories")}>{names(book.categories)}</Detail>
            )}
            {book.publicationYear !== null && (
              <Detail label={t("BookFields.publicationYear")}>
                {format.number(book.publicationYear, "year")}
              </Detail>
            )}
            {book.description && (
              <Detail label={t("BookFields.description")}>
                <span dir="auto" className="block whitespace-pre-line">
                  {book.description}
                </span>
              </Detail>
            )}
          </dl>
          <Link
            href={`/manage/books/${book.id}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("ManageBooks.edit")}
          </Link>
        </div>
      </div>
      <section aria-labelledby="copies" className="flex flex-col gap-4">
        <h2 id="copies" className="text-xl font-semibold">
          {t("ManageBooks.copiesTitle")}
        </h2>
        <CopyList copies={book.copies} />
        {!book.retired && <AddCopiesForm bookId={book.id} />}
      </section>
      <div className="flex max-w-xl flex-col items-start gap-3 border-t border-border pt-6">
        <BookStatus bookId={book.id} retired={book.retired} />
      </div>
    </div>
  );
}
