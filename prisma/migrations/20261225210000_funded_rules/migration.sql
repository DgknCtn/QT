-- CreateEnum
CREATE TYPE "DrawdownMode" AS ENUM ('STATIC', 'TRAILING', 'EOD');

-- CreateEnum
CREATE TYPE "DailyLossBase" AS ENUM ('DAY_START', 'DAY_HIGH');

-- AlterTable
ALTER TABLE "funded_accounts" ADD COLUMN     "brokerAccount" TEXT,
ADD COLUMN     "brokerSource" TEXT,
ADD COLUMN     "consistencyPct" DOUBLE PRECISION,
ADD COLUMN     "dailyLossBase" "DailyLossBase" NOT NULL DEFAULT 'DAY_START',
ADD COLUMN     "drawdownLocksAtStart" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "drawdownMode" "DrawdownMode" NOT NULL DEFAULT 'STATIC',
ADD COLUMN     "minTradingDays" INTEGER,
ADD COLUMN     "phase2ProfitTarget" DOUBLE PRECISION,
ADD COLUMN     "phaseStartedAt" TIMESTAMP(3);

