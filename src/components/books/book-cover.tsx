/**
 * The image hides the placeholder. If it can't be loaded, the placeholder stays.
 * Our server never fetches the address (specs/003 research R8).
 */
export function BookCover({ url }: { url: string | null }) {
  return (
    <div className="relative flex aspect-2/3 w-40 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-accent text-muted-foreground">
      <svg
        aria-hidden
        data-testid="cover-placeholder"
        viewBox="0 0 24 24"
        className="size-12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zm0 15A1.5 1.5 0 0 0 6.5 21H19v-3" />
      </svg>
      {url && (
        // Decorative: the title is next to it. next/image would need every site in advance.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}
