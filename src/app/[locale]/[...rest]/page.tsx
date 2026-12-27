import { notFound } from "next/navigation";

/** Gives unknown addresses the localised not-found page. */
export default function UnknownPage() {
  notFound();
}
