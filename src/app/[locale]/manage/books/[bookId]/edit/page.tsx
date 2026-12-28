import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { BookForm } from "@/components/books/book-form";
import { idSchema } from "@/lib/schemas/books";
import { getManagedBook, listCategories } from "@/server/services/books";
import { requireLibrarian } from "@/server/session";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("ManageBooks"))("editTitle") };
}

export default async function EditBookPage({
  params,
}: PageProps<"/[locale]/manage/books/[bookId]/edit">) {
  const locale = await getLocale();
  const bookId = idSchema.safeParse((await params).bookId);
  if (!bookId.success) notFound();
  const user = await requireLibrarian({
    locale,
    returnTo: `/${locale}/manage/books/${bookId.data}/edit`,
  });
  const [book, categories] = await Promise.all([
    getManagedBook(user, bookId.data),
    listCategories(user),
  ]);
  if (!book) notFound();
  const t = await getTranslations("ManageBooks");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">{t("editTitle")}</h1>
      <BookForm categories={categories} book={book} />
    </div>
  );
}
