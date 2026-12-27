import { afterAll, expect, test } from "vitest";
import { db } from "@/server/db";

afterAll(() => db.$disconnect());

test("the migrations enable the text extensions", async () => {
  const rows = await db.$queryRaw<{ extname: string }[]>`
    SELECT extname FROM pg_extension WHERE extname IN ('citext', 'pg_trgm') ORDER BY extname`;
  expect(rows.map((row) => row.extname)).toEqual(["citext", "pg_trgm"]);
});
