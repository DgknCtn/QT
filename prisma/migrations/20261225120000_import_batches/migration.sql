-- AlterTable
ALTER TABLE "users" ADD COLUMN     "noTradesUntil" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "broker_trades" ADD COLUMN     "costDataIncomplete" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "importBatchId" TEXT,
ADD COLUMN     "uncountedFees" JSONB;

-- CreateTable
CREATE TABLE "import_batches" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileHash" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL,
    "coveredFrom" TIMESTAMP(3),
    "coveredUntil" TIMESTAMP(3),
    "importedCount" INTEGER NOT NULL,
    "skippedCount" INTEGER NOT NULL,
    "warnings" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "import_batches_userId_createdAt_idx" ON "import_batches"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "broker_trades_importBatchId_idx" ON "broker_trades"("importBatchId");

-- AddForeignKey
ALTER TABLE "broker_trades" ADD CONSTRAINT "broker_trades_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "import_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- New tables do not inherit row level security (see 20261224000000).
ALTER TABLE "import_batches" ENABLE ROW LEVEL SECURITY;

-- Binance exports never include funding, so every position imported from one has
-- an incomplete cost. New imports set this themselves.
UPDATE "broker_trades" SET "costDataIncomplete" = true WHERE "source" = 'BINANCE_FUTURES';
