import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
