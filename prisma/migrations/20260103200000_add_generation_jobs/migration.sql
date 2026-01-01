ALTER TABLE "conversation_messages" ADD COLUMN     "generationJobId" TEXT;

CREATE TABLE "generation_jobs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conversationId" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "input" JSONB NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "progressMessage" TEXT,
    "partialResult" JSONB,
    "streamPosition" INTEGER NOT NULL DEFAULT 0,
    "result" JSONB,
    "html" TEXT,
    "tokenUsage" JSONB,
    "error" TEXT,
    "errorCode" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "nextRetryAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "workerId" TEXT,
    "lockedAt" TIMESTAMP(3),
    "lockExpiresAt" TIMESTAMP(3),

    CONSTRAINT "generation_jobs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "generation_jobs_tenantId_idx" ON "generation_jobs"("tenantId");
CREATE INDEX "generation_jobs_userId_idx" ON "generation_jobs"("userId");
CREATE INDEX "generation_jobs_conversationId_idx" ON "generation_jobs"("conversationId");
CREATE INDEX "generation_jobs_status_nextRetryAt_idx" ON "generation_jobs"("status", "nextRetryAt");
CREATE INDEX "generation_jobs_status_createdAt_idx" ON "generation_jobs"("status", "createdAt");
CREATE INDEX "generation_jobs_workerId_lockedAt_idx" ON "generation_jobs"("workerId", "lockedAt");
CREATE INDEX "generation_jobs_expiresAt_idx" ON "generation_jobs"("expiresAt");
CREATE INDEX "conversation_messages_generationJobId_idx" ON "conversation_messages"("generationJobId");

ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_generationJobId_fkey" FOREIGN KEY ("generationJobId") REFERENCES "generation_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
