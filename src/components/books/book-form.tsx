"use client";

import { useLocale, useTranslations } from "next-intl";
import { createBookAction, updateBookAction } from "@/actions/books";
import { FormError } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { useFormAction } from "@/components/use-form-action";
import { RestoreForm } from "./restore-form";

type Category = { id: string; name: string };
type Book = {
  id: string;
  title: string;
  authors: string[];
  isbn: string;
  publicationYear: number | null;
  description: string | null;
  coverUrl: string | null;
  categories: Category[];
};

/** Adds a book, or edits `book`. */
export function BookForm({ categories, book }: { categories: Category[]; book?: Book }) {
  const t = useTranslations();
  const locale = useLocale();
  const saveAction: typeof createBookAction = book ? updateBookAction : createBookAction;
  const { formRef, action, pending, scripted, result, formError, field } =
    useFormAction(saveAction);

  const saved: Record<string, string> = book
    ? {
        title: book.title,
        authors: book.authors.join("\n"),
        isbn: book.isbn,
        publicationYear: String(book.publicationYear ?? ""),
        description: book.description ?? "",
        coverUrl: book.coverUrl ?? "",
        categoryIds: book.categories.map(({ id }) => id).join(","),
      }
    : { copies: "1" };
  /** What was typed wins over what is saved. */
  const filled = (name: string) => {
    const { defaultValue = saved[name], ...rest } = field(name);
    return { ...rest, defaultValue };
  };
  const chosen = filled("categoryIds");
  const chosenIds = chosen.defaultValue?.split(",") ?? [];
  const retiredBook = result && !result.ok ? result.retiredBook : undefined;

  return (
    <div className="flex max-w-xl flex-col gap-6">
      {retiredBook && (
        <section
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-border bg-accent px-4 py-3"
        >
          <p>
            {t("ManageBooks.restoreOffer")} <strong dir="auto">{retiredBook.title}</strong>
          </p>
          <p>{t("ManageBooks.restoreOfferHint")}</p>
          <RestoreForm bookId={retiredBook.id} />
        </section>
      )}
      {/* noValidate: our own messages, in the page's language, replace the browser's. */}
      <form ref={formRef} action={action} noValidate className="flex flex-col gap-5">
        <FormError error={formError} />
        <input type="hidden" name="locale" value={locale} />
        {scripted && <input type="hidden" name="scripted" value="1" />}
        {book && <input type="hidden" name="bookId" value={book.id} />}
        <FormField {...filled("title")} label={t("BookFields.title")} dir="auto" required />
        <FormField
          {...filled("authors")}
          label={t("BookFields.authors")}
          hint={t("BookFields.authorsHint")}
          rows={2}
          dir="auto"
          required
        />
        <FormField
          {...filled("isbn")}
          label={t("BookFields.isbn")}
          hint={t("BookFields.isbnHint")}
          dir="ltr"
          autoComplete="off"
          required
        />
        {categories.length > 0 && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-sm font-semibold">{t("BookFields.categories")}</legend>
            <div className="flex flex-wrap gap-x-6">
              {categories.map(({ id, name }) => (
                <label key={id} className="flex min-h-10 items-center gap-2">
                  <input
                    type="checkbox"
                    name="categoryIds"
                    value={id}
                    defaultChecked={chosenIds.includes(id)}
                    className="size-5 accent-primary"
                  />
                  <span dir="auto">{name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <FormField
          {...filled("newCategories")}
          label={t("BookFields.newCategories")}
          hint={t("BookFields.newCategoriesHint")}
          rows={2}
          dir="auto"
        />
        <FormField
          {...filled("publicationYear")}
          label={t("BookFields.publicationYear")}
          inputMode="numeric"
          autoComplete="off"
        />
        <FormField
          {...filled("description")}
          label={t("BookFields.description")}
          rows={5}
          dir="auto"
        />
        <FormField
          {...filled("coverUrl")}
          label={t("BookFields.coverUrl")}
          hint={t("BookFields.coverUrlHint")}
          type="url"
          dir="ltr"
          autoComplete="off"
        />
        {!book && (
          <FormField
            {...filled("copies")}
            label={t("BookFields.copies")}
            hint={t("BookFields.copiesHint")}
            inputMode="numeric"
            autoComplete="off"
            required
          />
        )}
        <Button type="submit" disabled={pending}>
          {t("ManageBooks.save")}
        </Button>
      </form>
    </div>
  );
}
