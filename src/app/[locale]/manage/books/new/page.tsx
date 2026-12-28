import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { BookForm } from "@/components/books/book-form";
import { listCategories } from "@/server/services/books";
import { requireLibrarian } from "@/server/session";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("ManageBooks"))("newTitle") };
}

export default async function NewBookPage() {
  const locale = await getLocale();
  const user = await requireLibrarian({ locale, returnTo: `/${locale}/manage/books/new` });
  const t = await getTranslations("ManageBooks");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">{t("newTitle")}</h1>
      <BookForm categories={await listCategories(user)} />
    </div>
  );
}
