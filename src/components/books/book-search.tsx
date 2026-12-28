import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** A plain GET form, so a search has its own address and needs no JavaScript. */
export async function BookSearch({ q, retired }: { q: string; retired: boolean }) {
  const t = await getTranslations("ManageBooks");
  return (
    <form
      role="search"
      action={`/${await getLocale()}/manage/books`}
      className="flex flex-wrap items-end gap-x-4 gap-y-3"
    >
      <div className="flex min-w-60 flex-1 flex-col gap-1.5">
        <Label htmlFor="book-search">{t("searchLabel")}</Label>
        <Input id="book-search" type="search" name="q" defaultValue={q} dir="auto" />
      </div>
      <label className="flex min-h-10 items-center gap-2">
        <input
          type="checkbox"
          name="retired"
          value="1"
          defaultChecked={retired}
          className="size-5 accent-primary"
        />
        {t("showRetired")}
      </label>
      <Button type="submit">{t("search")}</Button>
    </form>
  );
}
