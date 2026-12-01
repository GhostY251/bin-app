CREATE EXTENSION IF NOT EXISTS timescaledb;
-- CreateEnum
CREATE TYPE "AccountRole" AS ENUM ('ADMIN', 'TEAM');

-- CreateEnum
CREATE TYPE "BinStatus" AS ENUM ('UNASSIGNED', 'ACTIVE', 'RETIRED');

-- CreateEnum
CREATE TYPE "ServiceState" AS ENUM ('NORMAL', 'MAINTENANCE', 'OUT_OF_SERVICE');

-- CreateEnum
CREATE TYPE "ContainerType" AS ENUM ('ORGANIC', 'GLASS', 'PLASTIC', 'UNSORTED');

-- CreateEnum
CREATE TYPE "FillState" AS ENUM ('UNKNOWN', 'OK', 'NEAR_FULL', 'URGENT', 'FULL');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('NEAR_FULL', 'URGENT', 'CONTAINER_FULL', 'BIN_FULL_LOCKED', 'MISROUTED', 'FAULT', 'OFFLINE');

-- CreateEnum
CREATE TYPE "WorkflowState" AS ENUM ('NEW', 'SEEN', 'DONE');

-- CreateEnum
CREATE TYPE "FeedbackType" AS ENUM ('FULL', 'DIRTY', 'BROKEN', 'WRONG_SORTING', 'OTHER');

-- CreateEnum
CREATE TYPE "MissionStatus" AS ENUM ('PROPOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StopStatus" AS ENUM ('PLANNED', 'COLLECTED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('INSTALL', 'PROBLEM', 'NOTE');

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AccountRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#0F766E',
    "capacityKg" DOUBLE PRECISION NOT NULL,
    "onDuty" BOOLEAN NOT NULL DEFAULT false,
    "dutySince" TIMESTAMPTZ(3),
    "lastLat" DOUBLE PRECISION,
    "lastLng" DOUBLE PRECISION,
    "lastAccuracyM" DOUBLE PRECISION,
    "lastLocationAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bins" (
    "id" TEXT NOT NULL,
    "claimCode" TEXT NOT NULL,
    "name" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "status" "BinStatus" NOT NULL DEFAULT 'UNASSIGNED',
    "serviceState" "ServiceState" NOT NULL DEFAULT 'NORMAL',
    "serviceNote" TEXT,
    "serviceSince" TIMESTAMPTZ(3),
    "reportIntervalS" INTEGER NOT NULL DEFAULT 60,
    "online" BOOLEAN NOT NULL DEFAULT false,
    "inletState" TEXT,
    "piSettingsV" INTEGER,
    "settingsVersion" INTEGER NOT NULL DEFAULT 1,
    "settingsAckedVersion" INTEGER NOT NULL DEFAULT 0,
    "settingsAckedAt" TIMESTAMPTZ(3),
    "firstSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimedAt" TIMESTAMPTZ(3),
    "lastSeenAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compartments" (
    "id" SERIAL NOT NULL,
    "binId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "type" "ContainerType" NOT NULL,
    "weightLimitKg" DOUBLE PRECISION NOT NULL,
    "nearPct" INTEGER NOT NULL DEFAULT 70,
    "urgentPct" INTEGER NOT NULL DEFAULT 90,
    "levelPct" DOUBLE PRECISION,
    "distanceCm" DOUBLE PRECISION,
    "weightKg" DOUBLE PRECISION,
    "quality" TEXT,
    "fillState" "FillState" NOT NULL DEFAULT 'UNKNOWN',
    "measuredAt" TIMESTAMPTZ(3),
    "lastCollectedAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "compartments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "readings" (
    "binId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "ts" TIMESTAMPTZ(3) NOT NULL,
    "distanceCm" DOUBLE PRECISION,
    "levelPct" DOUBLE PRECISION,
    "weightKg" DOUBLE PRECISION,
    "quality" TEXT,

    CONSTRAINT "readings_pkey" PRIMARY KEY ("binId","slot","ts")
) WITH (
  tsdb.hypertable,
  tsdb.partition_column = 'ts',
  tsdb.create_default_indexes = false,
  tsdb.columnstore = false
);

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "binId" TEXT NOT NULL,
    "slot" INTEGER,
    "type" "EventType" NOT NULL,
    "state" "WorkflowState" NOT NULL DEFAULT 'NEW',
    "detail" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clearedAt" TIMESTAMPTZ(3),
    "needsNotify" BOOLEAN NOT NULL DEFAULT false,
    "notifiedAt" TIMESTAMPTZ(3),
    "lastNotifyAt" TIMESTAMPTZ(3),
    "notifyAttempts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classifications" (
    "id" SERIAL NOT NULL,
    "binId" TEXT NOT NULL,
    "ts" TIMESTAMPTZ(3) NOT NULL,
    "predicted" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "usedSlot" INTEGER,

    CONSTRAINT "classifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" UUID NOT NULL,
    "binId" TEXT NOT NULL,
    "type" "FeedbackType" NOT NULL,
    "message" TEXT,
    "contact" TEXT,
    "state" "WorkflowState" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "missions" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "status" "MissionStatus" NOT NULL DEFAULT 'PROPOSED',
    "strategy" TEXT NOT NULL,
    "plannedDistanceKm" DOUBLE PRECISION,
    "plannedDurationMin" DOUBLE PRECISION,
    "plannedLoadKg" DOUBLE PRECISION,
    "proposedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMPTZ(3),
    "completedAt" TIMESTAMPTZ(3),
    "cancelledAt" TIMESTAMPTZ(3),

    CONSTRAINT "missions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mission_stops" (
    "id" UUID NOT NULL,
    "missionId" UUID NOT NULL,
    "binId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "etaAt" TIMESTAMPTZ(3),
    "loadKg" DOUBLE PRECISION,
    "reasons" JSONB,
    "status" "StopStatus" NOT NULL DEFAULT 'PLANNED',
    "arrivedAt" TIMESTAMPTZ(3),
    "collectedAt" TIMESTAMPTZ(3),
    "skippedAt" TIMESTAMPTZ(3),
    "skipReason" TEXT,

    CONSTRAINT "mission_stops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "team_messages" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "type" "MessageType" NOT NULL,
    "text" TEXT,
    "claimCode" TEXT,
    "binId" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "accuracyM" DOUBLE PRECISION,
    "capturedAt" TIMESTAMPTZ(3),
    "state" "WorkflowState" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "team_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_username_key" ON "accounts"("username");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_tokenHash_key" ON "sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "sessions_accountId_idx" ON "sessions"("accountId");

-- CreateIndex
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "teams_accountId_key" ON "teams"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "teams_name_key" ON "teams"("name");

-- CreateIndex
CREATE INDEX "shifts_teamId_startsAt_idx" ON "shifts"("teamId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "bins_claimCode_key" ON "bins"("claimCode");

-- CreateIndex
CREATE INDEX "bins_status_idx" ON "bins"("status");

-- CreateIndex
CREATE INDEX "bins_updatedAt_idx" ON "bins"("updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "compartments_binId_slot_key" ON "compartments"("binId", "slot");

-- CreateIndex
CREATE INDEX "events_binId_type_clearedAt_idx" ON "events"("binId", "type", "clearedAt");

-- CreateIndex
CREATE INDEX "events_state_createdAt_idx" ON "events"("state", "createdAt");

-- CreateIndex
CREATE INDEX "events_needsNotify_notifiedAt_idx" ON "events"("needsNotify", "notifiedAt");

-- CreateIndex
CREATE INDEX "classifications_binId_ts_idx" ON "classifications"("binId", "ts");

-- CreateIndex
CREATE INDEX "feedback_state_createdAt_idx" ON "feedback"("state", "createdAt");

-- CreateIndex
CREATE INDEX "feedback_binId_createdAt_idx" ON "feedback"("binId", "createdAt");

-- CreateIndex
CREATE INDEX "missions_teamId_status_idx" ON "missions"("teamId", "status");

-- CreateIndex
CREATE INDEX "missions_status_proposedAt_idx" ON "missions"("status", "proposedAt");

-- CreateIndex
CREATE INDEX "mission_stops_binId_status_idx" ON "mission_stops"("binId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "mission_stops_missionId_seq_key" ON "mission_stops"("missionId", "seq");

-- CreateIndex
CREATE INDEX "team_messages_state_createdAt_idx" ON "team_messages"("state", "createdAt");

-- CreateIndex
CREATE INDEX "team_messages_teamId_createdAt_idx" ON "team_messages"("teamId", "createdAt");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compartments" ADD CONSTRAINT "compartments_binId_fkey" FOREIGN KEY ("binId") REFERENCES "bins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_binId_fkey" FOREIGN KEY ("binId") REFERENCES "bins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classifications" ADD CONSTRAINT "classifications_binId_fkey" FOREIGN KEY ("binId") REFERENCES "bins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_binId_fkey" FOREIGN KEY ("binId") REFERENCES "bins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "missions" ADD CONSTRAINT "missions_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission_stops" ADD CONSTRAINT "mission_stops_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "missions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission_stops" ADD CONSTRAINT "mission_stops_binId_fkey" FOREIGN KEY ("binId") REFERENCES "bins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_messages" ADD CONSTRAINT "team_messages_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_messages" ADD CONSTRAINT "team_messages_binId_fkey" FOREIGN KEY ("binId") REFERENCES "bins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

