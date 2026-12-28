import type { ReactNode } from "react";

/** The shared layout of the account pages. */
export function AuthPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {children}
    </div>
  );
}
