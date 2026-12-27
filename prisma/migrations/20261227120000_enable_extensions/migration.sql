-- Raw SQL, because schema.prisma can't express extensions here (T400-R5).

-- T200-R12: email addresses and category names that ignore letter case
CREATE EXTENSION IF NOT EXISTS citext;

-- T200-R10: trigram indexes for catalogue search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
