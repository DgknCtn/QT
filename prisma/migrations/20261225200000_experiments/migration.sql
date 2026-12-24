-- CreateTable
CREATE TABLE "experiments" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "session" "Session",
    "quarter90" "QuarterCycle",
    "targetCount" INTEGER NOT NULL DEFAULT 30,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "experiments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "experiments_userId_startedAt_idx" ON "experiments"("userId", "startedAt");

-- AddForeignKey
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- New tables do not inherit row level security (see 20261224000000).
ALTER TABLE "experiments" ENABLE ROW LEVEL SECURITY;
