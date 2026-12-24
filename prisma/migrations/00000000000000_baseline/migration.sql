-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Session" AS ENUM ('LONDON', 'NY_AM', 'NY_PM', 'ASIA');

-- CreateEnum
CREATE TYPE "MarketGroup" AS ENUM ('INDICES', 'FOREX', 'CRYPTO');

-- CreateEnum
CREATE TYPE "Triad" AS ENUM ('NQ_ES_YM', 'EU_GU_DXY', 'BTC_ETH_TOTAL3');

-- CreateEnum
CREATE TYPE "Bias" AS ENUM ('LONG', 'SHORT', 'NEUTRAL', 'WAIT');

-- CreateEnum
CREATE TYPE "Confidence" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "Po3State" AS ENUM ('ACCUMULATION', 'MANIPULATION', 'DISTRIBUTION', 'X', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "MmxmStage" AS ENUM ('ACCUMULATION', 'MANIPULATION', 'DISTRIBUTION', 'REVERSAL', 'CONTINUATION', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "WeeklyCycle" AS ENUM ('MONDAY_Q1', 'TUESDAY_Q2', 'WEDNESDAY_Q3', 'THURSDAY_Q4', 'FRIDAY_SPECIAL');

-- CreateEnum
CREATE TYPE "DailyCycle" AS ENUM ('ASIA', 'LONDON', 'NY_AM', 'NY_PM');

-- CreateEnum
CREATE TYPE "QuarterCycle" AS ENUM ('Q1', 'Q2', 'Q3', 'Q4');

-- CreateEnum
CREATE TYPE "Q1Quality" AS ENUM ('TIGHT_RANGE', 'OVEREXTENDED', 'DISTORTED', 'CLEAN_ACCUMULATION', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ExpectedBehavior" AS ENUM ('EXPANSION', 'CONSOLIDATION', 'REVERSAL', 'CONTINUATION', 'WAIT');

-- CreateEnum
CREATE TYPE "LiquidityTarget" AS ENUM ('PREV_DAY_HIGH', 'PREV_DAY_LOW', 'PREV_WEEK_HIGH', 'PREV_WEEK_LOW', 'PREV_6H_HIGH', 'PREV_6H_LOW', 'DFR_PROJECTION', 'NWOG_NDOG', 'FVG_IMBALANCE', 'EQUAL_HIGHS_LOWS', 'CUSTOM');

-- CreateEnum
CREATE TYPE "GoNoGoStatus" AS ENUM ('GO', 'NO_GO', 'WAIT', 'REVIEW_LATER', 'MISSED_SETUP');

-- CreateEnum
CREATE TYPE "FridayHandling" AS ENUM ('SPECIAL', 'SEPARATE_FRACTAL', 'NO_TRADE', 'REVIEW_DAY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "LevelType" AS ENUM ('TYO', 'TMO', 'TWO', 'TDO', 'TSO', 'TMSO', 'PREV_HIGH', 'PREV_LOW', 'DFR_HIGH', 'DFR_LOW', 'DFR_MID', 'DFR_PROJECTION', 'FVG', 'OB', 'NWOG', 'NDOG', 'EQUAL_HIGHS', 'EQUAL_LOWS', 'CUSTOM_POI', 'CUSTOM_TOI');

-- CreateEnum
CREATE TYPE "LevelStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'REACHED');

-- CreateEnum
CREATE TYPE "Timeframe" AS ENUM ('MONTHLY', 'WEEKLY', 'DAILY', 'H4', 'H1', 'M90', 'M15', 'M5', 'M1', 'S15', 'CUSTOM');

-- CreateEnum
CREATE TYPE "DFRType" AS ENUM ('MONTHLY', 'WEEKLY', 'DAILY_ADFR', 'M90', 'CUSTOM');

-- CreateEnum
CREATE TYPE "DFRq1Quality" AS ENUM ('CONSOLIDATION', 'EXPANSION', 'MIXED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ThreeState" AS ENUM ('YES', 'NO', 'UNSURE');

-- CreateEnum
CREATE TYPE "QualityBand" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "SSMTType" AS ENUM ('STANDARD_SSMT', 'HSSMT', 'ISSMT', 'SD', 'SMTF', 'PG', 'OC_DIVERGENCE', 'OTHER');

-- CreateEnum
CREATE TYPE "SSMTLocation" AS ENUM ('PREV_QUARTER_HIGH', 'PREV_QUARTER_LOW', 'PREV_DAY_HIGH', 'PREV_DAY_LOW', 'PREV_6H_HIGH_LOW', 'DFR_HIGH_LOW', 'DFR_PROJECTION', 'TRUE_OPEN', 'NWOG_NDOG', 'OTHER');

-- CreateEnum
CREATE TYPE "ConfirmationType" AS ENUM ('PSP', 'PRC', 'SMTF', 'PG', 'OC_DIVERGENCE', 'CISD', 'FVG_REACTION', 'SD_REFINEMENT', 'NONE');

-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('LONG', 'SHORT');

-- CreateEnum
CREATE TYPE "SetupType" AS ENUM ('REVERSAL', 'CONTINUATION', 'EXPANSION', 'RETRACEMENT', 'MISSED', 'CUSTOM');

-- CreateEnum
CREATE TYPE "EntryModel" AS ENUM ('MARKET', 'LIMIT', 'CISD_AFTER_CONFIRMATION', 'FVG_GAP_REACTION', 'PRC_CONTINUATION', 'PSP_AGGRESSIVE', 'SMTF_PG_CONTINUATION', 'SD_REFINEMENT', 'NO_ENTRY');

-- CreateEnum
CREATE TYPE "StopLogic" AS ENUM ('SWING_HIGH_LOW', 'PRC_HIGH_LOW', 'GAP_FVG_INVALIDATION', 'DFR_INVALIDATION', 'STRUCTURAL_INVALIDATION', 'OTHER');

-- CreateEnum
CREATE TYPE "TradeResult" AS ENUM ('WIN', 'LOSS', 'BE', 'PARTIAL', 'MISSED', 'NO_TRADE');

-- CreateEnum
CREATE TYPE "ProcessGrade" AS ENUM ('A_PLUS', 'B', 'C', 'RULE_BREAK', 'UNREVIEWED');

-- CreateEnum
CREATE TYPE "PlanFollowed" AS ENUM ('YES', 'NO', 'PARTIAL');

-- CreateEnum
CREATE TYPE "GoStatusAtEntry" AS ENUM ('GO', 'NO_GO_BUT_ENTERED', 'WAIT_BUT_ENTERED', 'NO_CHECKLIST');

-- CreateEnum
CREATE TYPE "TagCategory" AS ENUM ('MISTAKE', 'POSITIVE', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ScreenshotType" AS ENUM ('HTF_CONTEXT', 'ENTRY', 'EXIT', 'MISSED_SETUP', 'REVIEW');

-- CreateEnum
CREATE TYPE "ConceptCategory" AS ENUM ('QT_BASICS', 'TRUE_OPENS', 'SSMT_CORRELATION', 'CONFIRMATION', 'DFR', 'BIAS_NARRATIVE', 'RISK_EXECUTION');

-- CreateEnum
CREATE TYPE "ConfidenceLevel" AS ENUM ('NEW', 'LEARNING', 'PRACTICING', 'COMFORTABLE', 'MASTERED');

-- CreateEnum
CREATE TYPE "EventImpact" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "EventSource" AS ENUM ('MANUAL', 'API');

-- CreateEnum
CREATE TYPE "EventRiskTag" AS ENUM ('IGNORE', 'WATCH', 'HIGH_RISK', 'NO_TRADE_WINDOW', 'DATA_HIGH_LOW_RELEVANT');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'PASSED', 'FAILED', 'REVIEW');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'STUDENT');

-- CreateEnum
CREATE TYPE "MenteeStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('VIDEO', 'DOCUMENT', 'LINK', 'IMAGE');

-- CreateEnum
CREATE TYPE "MarketAnalysisType" AS ENUM ('PRE_MARKET', 'INTRADAY', 'EOD', 'EOW');

-- CreateEnum
CREATE TYPE "MarketInstrument" AS ENUM ('NQ', 'ES', 'YM');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "preferredSessions" TEXT[] DEFAULT ARRAY['NY_AM']::TEXT[],
    "maxRiskPerTrade" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "maxDailyRisk" DOUBLE PRECISION NOT NULL DEFAULT 3.0,
    "dailyLossLimitUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "maxConsecutiveLosses" INTEGER NOT NULL DEFAULT 0,
    "defaultMarkets" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_preps" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "session" "Session" NOT NULL,
    "marketGroup" "MarketGroup" NOT NULL,
    "triad" "Triad" NOT NULL,
    "primaryInstrument" TEXT NOT NULL,
    "secondaryInstruments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "htfBias" "Bias" NOT NULL DEFAULT 'WAIT',
    "htfBiasConfidence" "Confidence" NOT NULL DEFAULT 'MEDIUM',
    "htfTarget" TEXT,
    "htfInvalidation" TEXT,
    "htfBiasExplanation" TEXT,
    "weeklyPo3State" "Po3State" NOT NULL DEFAULT 'UNKNOWN',
    "dailyPo3State" "Po3State" NOT NULL DEFAULT 'UNKNOWN',
    "mmxmStage" "MmxmStage" NOT NULL DEFAULT 'UNKNOWN',
    "activeCycleWeekly" "WeeklyCycle",
    "activeCycleDaily" "DailyCycle",
    "active90mCycle" "QuarterCycle",
    "activeMicroCycle" "QuarterCycle",
    "q1Quality" "Q1Quality",
    "expectedBehavior" "ExpectedBehavior",
    "mainLiquidityTarget" "LiquidityTarget",
    "customLiqTarget" TEXT,
    "trueOpenSummary" JSONB,
    "dfrSummary" JSONB,
    "ssmtSummary" JSONB,
    "confirmationSummary" JSONB,
    "newsSummary" JSONB,
    "entrySummary" JSONB,
    "currentPrice" DOUBLE PRECISION,
    "goNoGoStatus" "GoNoGoStatus",
    "goNoGoReason" TEXT,
    "completionScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "qualityScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isDraft" BOOLEAN NOT NULL DEFAULT true,
    "fridayHandling" "FridayHandling",
    "biasRevisedFrom" "Bias",
    "biasRevisionReason" TEXT,
    "biasRevisionTrigger" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_preps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "levels" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyPrepId" TEXT,
    "instrument" TEXT NOT NULL,
    "marketGroup" "MarketGroup" NOT NULL,
    "levelType" "LevelType" NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "timeframe" "Timeframe" NOT NULL,
    "dateValidFrom" TIMESTAMP(3),
    "dateValidTo" TIMESTAMP(3),
    "status" "LevelStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dfrs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyPrepId" TEXT,
    "dfrType" "DFRType" NOT NULL,
    "timeframeAlignment" "Timeframe",
    "q1StartTime" TIMESTAMP(3),
    "q1EndTime" TIMESTAMP(3),
    "t2High" DOUBLE PRECISION,
    "t2Low" DOUBLE PRECISION,
    "t3High" DOUBLE PRECISION,
    "t3Low" DOUBLE PRECISION,
    "dfrHigh" DOUBLE PRECISION,
    "dfrLow" DOUBLE PRECISION,
    "dfrMid" DOUBLE PRECISION,
    "projection1" DOUBLE PRECISION,
    "projection2" DOUBLE PRECISION,
    "projectionNeg1" DOUBLE PRECISION,
    "projectionNeg2" DOUBLE PRECISION,
    "q1Quality" "DFRq1Quality",
    "highLowEqualsQ1" "ThreeState",
    "dfrQualityScore" INTEGER NOT NULL DEFAULT 0,
    "dfrQualityBand" "QualityBand",
    "alignsWithBias" BOOLEAN,
    "nearPriorPoi" BOOLEAN,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dfrs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ssmt_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyPrepId" TEXT,
    "marketGroup" "MarketGroup" NOT NULL,
    "triad" "Triad" NOT NULL,
    "primaryInstrument" TEXT NOT NULL,
    "ssmtType" "SSMTType" NOT NULL,
    "locationType" "SSMTLocation" NOT NULL,
    "locationPrice" DOUBLE PRECISION,
    "timeframe" "Timeframe" NOT NULL,
    "assetABehavior" TEXT,
    "assetBBehavior" TEXT,
    "assetCBehavior" TEXT,
    "strongAsset" TEXT,
    "weakAsset" TEXT,
    "alignsWithBias" "ThreeState",
    "randomSmtFlag" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ssmt_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "confirmations" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyPrepId" TEXT,
    "ssmtEventId" TEXT,
    "confirmationType" "ConfirmationType" NOT NULL,
    "timeframe" "Timeframe" NOT NULL,
    "tfAlignmentValid" "ThreeState",
    "entryRelevance" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "confirmations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trades" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyPrepId" TEXT,
    "date" DATE NOT NULL,
    "instrument" TEXT NOT NULL,
    "marketGroup" "MarketGroup" NOT NULL,
    "triad" "Triad" NOT NULL,
    "session" "Session" NOT NULL,
    "direction" "Direction" NOT NULL,
    "setupType" "SetupType" NOT NULL,
    "entryModel" "EntryModel" NOT NULL,
    "entryPrice" DOUBLE PRECISION,
    "stopPrice" DOUBLE PRECISION,
    "stopLogic" "StopLogic",
    "tp1" DOUBLE PRECISION,
    "tp2" DOUBLE PRECISION,
    "tp3" DOUBLE PRECISION,
    "mainDol" DOUBLE PRECISION,
    "riskPercent" DOUBLE PRECISION,
    "rResult" DOUBLE PRECISION,
    "pnlPoints" DOUBLE PRECISION,
    "pnlCurrency" DOUBLE PRECISION,
    "result" "TradeResult" NOT NULL,
    "processScore" DOUBLE PRECISION,
    "processGrade" "ProcessGrade",
    "planFollowed" "PlanFollowed",
    "goStatusAtEntry" "GoStatusAtEntry",
    "nearNews" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "TagCategory" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trade_tags" (
    "tradeId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "trade_tags_pkey" PRIMARY KEY ("tradeId","tagId")
);

-- CreateTable
CREATE TABLE "screenshots" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tradeId" TEXT,
    "dailyPrepId" TEXT,
    "conceptId" TEXT,
    "fileUrl" TEXT NOT NULL,
    "screenshotType" "ScreenshotType" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "screenshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concepts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "ConceptCategory" NOT NULL,
    "definition" TEXT,
    "whyItMatters" TEXT,
    "whenToUse" TEXT,
    "whenNotToUse" TEXT,
    "requiredConditions" TEXT,
    "commonMistakes" TEXT,
    "checklistQuestions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isSystemConcept" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "concepts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concept_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conceptId" TEXT NOT NULL,
    "confidenceLevel" "ConfidenceLevel" NOT NULL DEFAULT 'NEW',
    "userNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "concept_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "economic_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "dateTime" TIMESTAMP(3) NOT NULL,
    "currency" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "impact" "EventImpact" NOT NULL,
    "source" "EventSource" NOT NULL DEFAULT 'MANUAL',
    "userRiskTag" "EventRiskTag",
    "noTradeBeforeMinutes" INTEGER,
    "noTradeAfterMinutes" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "economic_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_goals" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "targetR" DOUBLE PRECISION,
    "targetWinRate" DOUBLE PRECISION,
    "targetTrades" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "monthly_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funded_accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "firmName" TEXT NOT NULL,
    "phase" INTEGER NOT NULL DEFAULT 1,
    "accountId" TEXT,
    "startingBalance" DOUBLE PRECISION NOT NULL,
    "currentEquity" DOUBLE PRECISION NOT NULL,
    "profitTarget" DOUBLE PRECISION NOT NULL,
    "phase2StartBalance" DOUBLE PRECISION,
    "maxDailyLoss" DOUBLE PRECISION NOT NULL,
    "maxTotalLoss" DOUBLE PRECISION NOT NULL,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "funded_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equity_logs" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "equity" DOUBLE PRECISION NOT NULL,
    "pnlToday" DOUBLE PRECISION,
    "note" TEXT,

    CONSTRAINT "equity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentee_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "MenteeStatus" NOT NULL DEFAULT 'PENDING',
    "approvedAt" TIMESTAMP(3),
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentee_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentor_notes" (
    "id" TEXT NOT NULL,
    "menteeId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentor_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "courses" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chapters" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "chapters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "videoUrl" TEXT,
    "documentUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resources" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" "ResourceType" NOT NULL,
    "url" TEXT NOT NULL,
    "category" TEXT,
    "lessonId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notion_pages" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "category" TEXT,
    "emoji" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notion_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_reviews" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "wentWell" TEXT,
    "toImprove" TEXT,
    "nextFocus" TEXT,
    "commitment" TEXT,
    "overallRating" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "weekly_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playbook_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "conditions" TEXT[],
    "management" TEXT[],
    "invalidation" TEXT[],
    "notes" TEXT,
    "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playbook_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_trades" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "account" TEXT,
    "instrument" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "entryPrice" DOUBLE PRECISION NOT NULL,
    "exitPrice" DOUBLE PRECISION NOT NULL,
    "entryTime" TIMESTAMP(3) NOT NULL,
    "exitTime" TIMESTAMP(3) NOT NULL,
    "durationSec" INTEGER,
    "grossPnl" DOUBLE PRECISION,
    "commission" DOUBLE PRECISION,
    "fees" DOUBLE PRECISION,
    "netPnl" DOUBLE PRECISION,
    "riskUsd" DOUBLE PRECISION,
    "journalNote" TEXT,
    "chartUrl" TEXT,
    "externalRef" TEXT NOT NULL,
    "rawRow" JSONB,
    "tradeId" TEXT,
    "fundingFee" DOUBLE PRECISION,
    "baseAsset" TEXT,
    "session" "Session",
    "quarter90" "QuarterCycle",
    "quarterMicro" "QuarterCycle",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "broker_trades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_weeks" (
    "id" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "weekEnd" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_weeks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_days" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "marketWeekId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_messages" (
    "id" TEXT NOT NULL,
    "marketDayId" TEXT NOT NULL,
    "sourceChannel" TEXT NOT NULL,
    "analysisType" "MarketAnalysisType" NOT NULL,
    "author" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "content" TEXT NOT NULL,
    "sourceMessageId" TEXT,
    "sourceFile" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_attachments" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "thumbnailStorageKey" TEXT,
    "originalFilename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "checksum" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "market_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instrument_references" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "instrument" "MarketInstrument" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "instrument_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_import_runs" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'running',
    "filesTotal" INTEGER NOT NULL DEFAULT 0,
    "filesDone" INTEGER NOT NULL DEFAULT 0,
    "imported" INTEGER NOT NULL DEFAULT 0,
    "duplicates" INTEGER NOT NULL DEFAULT 0,
    "errors" INTEGER NOT NULL DEFAULT 0,
    "errorDetail" JSONB,
    "triggeredBy" TEXT,

    CONSTRAINT "market_import_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "daily_preps_userId_date_idx" ON "daily_preps"("userId", "date");

-- CreateIndex
CREATE INDEX "levels_userId_instrument_idx" ON "levels"("userId", "instrument");

-- CreateIndex
CREATE INDEX "levels_dailyPrepId_idx" ON "levels"("dailyPrepId");

-- CreateIndex
CREATE INDEX "dfrs_userId_idx" ON "dfrs"("userId");

-- CreateIndex
CREATE INDEX "dfrs_dailyPrepId_idx" ON "dfrs"("dailyPrepId");

-- CreateIndex
CREATE INDEX "ssmt_events_userId_idx" ON "ssmt_events"("userId");

-- CreateIndex
CREATE INDEX "ssmt_events_dailyPrepId_idx" ON "ssmt_events"("dailyPrepId");

-- CreateIndex
CREATE INDEX "confirmations_userId_idx" ON "confirmations"("userId");

-- CreateIndex
CREATE INDEX "confirmations_dailyPrepId_idx" ON "confirmations"("dailyPrepId");

-- CreateIndex
CREATE INDEX "confirmations_ssmtEventId_idx" ON "confirmations"("ssmtEventId");

-- CreateIndex
CREATE INDEX "trades_userId_date_idx" ON "trades"("userId", "date");

-- CreateIndex
CREATE INDEX "trades_userId_instrument_idx" ON "trades"("userId", "instrument");

-- CreateIndex
CREATE INDEX "trades_dailyPrepId_idx" ON "trades"("dailyPrepId");

-- CreateIndex
CREATE UNIQUE INDEX "tags_userId_name_key" ON "tags"("userId", "name");

-- CreateIndex
CREATE INDEX "screenshots_userId_idx" ON "screenshots"("userId");

-- CreateIndex
CREATE INDEX "screenshots_tradeId_idx" ON "screenshots"("tradeId");

-- CreateIndex
CREATE INDEX "screenshots_dailyPrepId_idx" ON "screenshots"("dailyPrepId");

-- CreateIndex
CREATE INDEX "concept_progress_conceptId_idx" ON "concept_progress"("conceptId");

-- CreateIndex
CREATE UNIQUE INDEX "concept_progress_userId_conceptId_key" ON "concept_progress"("userId", "conceptId");

-- CreateIndex
CREATE INDEX "economic_events_userId_dateTime_idx" ON "economic_events"("userId", "dateTime");

-- CreateIndex
CREATE INDEX "economic_events_dateTime_idx" ON "economic_events"("dateTime");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_goals_userId_year_month_key" ON "monthly_goals"("userId", "year", "month");

-- CreateIndex
CREATE INDEX "funded_accounts_userId_idx" ON "funded_accounts"("userId");

-- CreateIndex
CREATE INDEX "equity_logs_accountId_date_idx" ON "equity_logs"("accountId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "mentee_profiles_userId_key" ON "mentee_profiles"("userId");

-- CreateIndex
CREATE INDEX "mentor_notes_menteeId_idx" ON "mentor_notes"("menteeId");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_progress_userId_lessonId_key" ON "lesson_progress"("userId", "lessonId");

-- CreateIndex
CREATE INDEX "resources_lessonId_idx" ON "resources"("lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_reviews_userId_weekStart_key" ON "weekly_reviews"("userId", "weekStart");

-- CreateIndex
CREATE INDEX "playbook_entries_userId_idx" ON "playbook_entries"("userId");

-- CreateIndex
CREATE INDEX "broker_trades_userId_entryTime_idx" ON "broker_trades"("userId", "entryTime");

-- CreateIndex
CREATE INDEX "broker_trades_tradeId_idx" ON "broker_trades"("tradeId");

-- CreateIndex
CREATE INDEX "broker_trades_userId_source_idx" ON "broker_trades"("userId", "source");

-- CreateIndex
CREATE INDEX "broker_trades_userId_baseAsset_idx" ON "broker_trades"("userId", "baseAsset");

-- CreateIndex
CREATE UNIQUE INDEX "broker_trades_userId_externalRef_key" ON "broker_trades"("userId", "externalRef");

-- CreateIndex
CREATE UNIQUE INDEX "market_weeks_weekStart_key" ON "market_weeks"("weekStart");

-- CreateIndex
CREATE INDEX "market_weeks_weekStart_weekEnd_idx" ON "market_weeks"("weekStart", "weekEnd");

-- CreateIndex
CREATE UNIQUE INDEX "market_days_date_key" ON "market_days"("date");

-- CreateIndex
CREATE INDEX "market_days_marketWeekId_idx" ON "market_days"("marketWeekId");

-- CreateIndex
CREATE UNIQUE INDEX "market_messages_sourceMessageId_key" ON "market_messages"("sourceMessageId");

-- CreateIndex
CREATE INDEX "market_messages_marketDayId_analysisType_idx" ON "market_messages"("marketDayId", "analysisType");

-- CreateIndex
CREATE INDEX "market_messages_timestamp_idx" ON "market_messages"("timestamp");

-- CreateIndex
CREATE INDEX "market_messages_sourceChannel_idx" ON "market_messages"("sourceChannel");

-- CreateIndex
CREATE INDEX "market_messages_contentHash_idx" ON "market_messages"("contentHash");

-- CreateIndex
CREATE INDEX "market_attachments_messageId_idx" ON "market_attachments"("messageId");

-- CreateIndex
CREATE INDEX "market_attachments_checksum_idx" ON "market_attachments"("checksum");

-- CreateIndex
CREATE INDEX "instrument_references_instrument_idx" ON "instrument_references"("instrument");

-- CreateIndex
CREATE UNIQUE INDEX "instrument_references_messageId_instrument_key" ON "instrument_references"("messageId", "instrument");

-- AddForeignKey
ALTER TABLE "daily_preps" ADD CONSTRAINT "daily_preps_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "levels" ADD CONSTRAINT "levels_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "levels" ADD CONSTRAINT "levels_dailyPrepId_fkey" FOREIGN KEY ("dailyPrepId") REFERENCES "daily_preps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dfrs" ADD CONSTRAINT "dfrs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dfrs" ADD CONSTRAINT "dfrs_dailyPrepId_fkey" FOREIGN KEY ("dailyPrepId") REFERENCES "daily_preps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ssmt_events" ADD CONSTRAINT "ssmt_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ssmt_events" ADD CONSTRAINT "ssmt_events_dailyPrepId_fkey" FOREIGN KEY ("dailyPrepId") REFERENCES "daily_preps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_dailyPrepId_fkey" FOREIGN KEY ("dailyPrepId") REFERENCES "daily_preps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_ssmtEventId_fkey" FOREIGN KEY ("ssmtEventId") REFERENCES "ssmt_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trades" ADD CONSTRAINT "trades_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trades" ADD CONSTRAINT "trades_dailyPrepId_fkey" FOREIGN KEY ("dailyPrepId") REFERENCES "daily_preps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tags" ADD CONSTRAINT "tags_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_tags" ADD CONSTRAINT "trade_tags_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "trades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_tags" ADD CONSTRAINT "trade_tags_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screenshots" ADD CONSTRAINT "screenshots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screenshots" ADD CONSTRAINT "screenshots_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "trades"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screenshots" ADD CONSTRAINT "screenshots_dailyPrepId_fkey" FOREIGN KEY ("dailyPrepId") REFERENCES "daily_preps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screenshots" ADD CONSTRAINT "screenshots_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "concepts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_progress" ADD CONSTRAINT "concept_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_progress" ADD CONSTRAINT "concept_progress_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "economic_events" ADD CONSTRAINT "economic_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_goals" ADD CONSTRAINT "monthly_goals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "funded_accounts" ADD CONSTRAINT "funded_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equity_logs" ADD CONSTRAINT "equity_logs_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "funded_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentee_profiles" ADD CONSTRAINT "mentee_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_notes" ADD CONSTRAINT "mentor_notes_menteeId_fkey" FOREIGN KEY ("menteeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "mentee_profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_reviews" ADD CONSTRAINT "weekly_reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playbook_entries" ADD CONSTRAINT "playbook_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_trades" ADD CONSTRAINT "broker_trades_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_trades" ADD CONSTRAINT "broker_trades_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "trades"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_days" ADD CONSTRAINT "market_days_marketWeekId_fkey" FOREIGN KEY ("marketWeekId") REFERENCES "market_weeks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_messages" ADD CONSTRAINT "market_messages_marketDayId_fkey" FOREIGN KEY ("marketDayId") REFERENCES "market_days"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_attachments" ADD CONSTRAINT "market_attachments_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "market_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instrument_references" ADD CONSTRAINT "instrument_references_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "market_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

