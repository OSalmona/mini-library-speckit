import { Suspense } from "react";
import { connection } from "next/server";

async function Failure(): Promise<never> {
  await connection();
  throw new Error("e2e-secret-detail");
}

/** Fails at request time. Built only when E2E=1 (see next.config.ts). */
export default function FailingPage() {
  return (
    <Suspense>
      <Failure />
    </Suspense>
  );
}
