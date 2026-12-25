-- Word search over the research archive read every message each time. The
-- expression must stay the same as in app/(app)/market-research/queries.ts.
-- Prisma cannot describe an index on an expression, so schema.prisma has none.
CREATE INDEX "market_messages_content_search_idx" ON "market_messages" USING GIN (to_tsvector('simple', "content"));
