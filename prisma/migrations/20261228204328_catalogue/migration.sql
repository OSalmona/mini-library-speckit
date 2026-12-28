-- Copy IDs (BR-08, specs/003 research R3). A sequence never gives a number twice,
-- even after a rollback. `lpad` alone would cut numbers above 6 digits.
CREATE SEQUENCE "copy_code_seq";
CREATE FUNCTION next_copy_code() RETURNS text LANGUAGE sql VOLATILE AS $$
  SELECT 'C-' || lpad(n::text, greatest(6, length(n::text)), '0')
    FROM nextval('copy_code_seq') AS n
$$;

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('ACTIVE', 'RETURNED');

-- CreateTable
CREATE TABLE "book" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "isbn" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "authors" TEXT[],
    "publication_year" INTEGER,
    "description" TEXT,
    "cover_url" TEXT,
    "search_text" TEXT NOT NULL,
    "retired_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" CITEXT NOT NULL,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "book_category" (
    "book_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "book_category_pkey" PRIMARY KEY ("book_id","category_id")
);

-- CreateTable
CREATE TABLE "copy" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL DEFAULT next_copy_code(),
    "book_id" UUID NOT NULL,
    "retired_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "copy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" TEXT NOT NULL,
    "copy_id" UUID NOT NULL,
    "status" "LoanStatus" NOT NULL DEFAULT 'ACTIVE',
    "borrowed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_date" DATE NOT NULL,
    "returned_at" TIMESTAMPTZ,
    "returned_by_id" TEXT,

    CONSTRAINT "loan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "book_isbn_key" ON "book"("isbn");

-- CreateIndex
CREATE INDEX "book_title_idx" ON "book"("title");

-- CreateIndex
CREATE INDEX "book_created_at_idx" ON "book"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "category_name_key" ON "category"("name");

-- CreateIndex
CREATE INDEX "book_category_category_id_book_id_idx" ON "book_category"("category_id", "book_id");

-- CreateIndex
CREATE UNIQUE INDEX "copy_code_key" ON "copy"("code");

-- CreateIndex
CREATE INDEX "copy_book_id_idx" ON "copy"("book_id");

-- CreateIndex
CREATE INDEX "loan_member_id_borrowed_at_idx" ON "loan"("member_id", "borrowed_at");

-- AddForeignKey
ALTER TABLE "book_category" ADD CONSTRAINT "book_category_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_category" ADD CONSTRAINT "book_category_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "copy" ADD CONSTRAINT "copy_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loan" ADD CONSTRAINT "loan_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loan" ADD CONSTRAINT "loan_copy_id_fkey" FOREIGN KEY ("copy_id") REFERENCES "copy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loan" ADD CONSTRAINT "loan_returned_by_id_fkey" FOREIGN KEY ("returned_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The rules below can't be written in schema.prisma (T400-R5).

-- BR-08: always the 13 digits, so both forms of one ISBN are the same.
ALTER TABLE "book" ADD CONSTRAINT "book_isbn_format" CHECK ("isbn" ~ '^97[89][0-9]{10}$');

-- P007-FR01, T200-R2
ALTER TABLE "book" ADD CONSTRAINT "book_title_not_empty" CHECK ("title" <> '');
ALTER TABLE "book" ADD CONSTRAINT "book_has_author" CHECK ("authors" IS NOT NULL AND cardinality("authors") > 0);
ALTER TABLE "book" ADD CONSTRAINT "book_publication_year_range" CHECK ("publication_year" >= 1000);

-- P007-D8
ALTER TABLE "book" ADD CONSTRAINT "book_cover_url_https" CHECK ("cover_url" LIKE 'https://%');

-- P003-D8, T200-R2
ALTER TABLE "category" ADD CONSTRAINT "category_name_not_empty" CHECK ("name" <> '');

-- BR-08
ALTER TABLE "copy" ADD CONSTRAINT "copy_code_format" CHECK ("code" ~ '^C-[0-9]{6,}$');

-- T200-R3, P005-FR09: a copy is on at most one active loan.
CREATE UNIQUE INDEX "loan_one_active_per_copy" ON "loan"("copy_id") WHERE "returned_at" IS NULL;

-- T200-R2: the status and the return date never disagree.
ALTER TABLE "loan" ADD CONSTRAINT "loan_returned_has_date" CHECK (("status" = 'RETURNED') = ("returned_at" IS NOT NULL));

-- P006-FR01: every return records the librarian.
ALTER TABLE "loan" ADD CONSTRAINT "loan_return_has_librarian" CHECK ("returned_at" IS NULL OR "returned_by_id" IS NOT NULL);

-- T200-R10: partial matches in the catalogue search.
CREATE INDEX "book_search_text_idx" ON "book" USING GIN ("search_text" gin_trgm_ops) WHERE "retired_at" IS NULL;

-- Engineering/database.md section 4.2: copy counts, active loans and reminders.
CREATE INDEX "copy_active_book_id_idx" ON "copy"("book_id") WHERE "retired_at" IS NULL;
CREATE INDEX "loan_active_member_id_idx" ON "loan"("member_id") WHERE "returned_at" IS NULL;
CREATE INDEX "loan_active_due_date_idx" ON "loan"("due_date") WHERE "returned_at" IS NULL;
