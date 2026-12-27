"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

// Only pages that exist (FR-009). Later phases add theirs here.
const items = [{ href: "/", label: "home" }] as const;

export function MainNavLinks({ current }: { current?: string }) {
  const t = useTranslations("Nav");
  return (
    <nav aria-label={t("label")}>
      <ul className="flex flex-wrap gap-4">
        {items.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === current ? "page" : undefined}
              className="inline-flex min-h-10 items-center underline-offset-4 hover:underline aria-[current=page]:font-semibold"
            >
              {t(label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function MainNav() {
  return <MainNavLinks current={usePathname()} />;
}
