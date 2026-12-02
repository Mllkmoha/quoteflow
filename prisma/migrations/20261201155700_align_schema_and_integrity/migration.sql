BEGIN;

-- Replace the legacy Outbox enum with the exact current schema values.
-- The preflight below rejects legacy PROCESSING rows before conversion.
CREATE TYPE "OutboxEventStatus_new" AS ENUM (
  'PENDING',
  'DISPATCHING',
  'AWAITING_CALLBACK',
  'SUCCEEDED',
  'FAILED'
);

-- Bring leads columns in line with the current Prisma schema.
ALTER TABLE "leads"
  ADD COLUMN "city" VARCHAR(120),
  ADD COLUMN "annual_electricity_consumption_kwh" INTEGER;

ALTER TABLE "leads"
  ALTER COLUMN "monthly_electricity_bill" DROP NOT NULL;

-- Do not invent missing customer data when upgrading an existing database.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "leads"
    WHERE "city" IS NULL
       OR "annual_electricity_consumption_kwh" IS NULL
  ) THEN
    RAISE EXCEPTION
      'Migration requires a manual backfill of leads.city and leads.annual_electricity_consumption_kwh before continuing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "outbox_events"
    WHERE "status"::text = 'PROCESSING'
  ) THEN
    RAISE EXCEPTION
      'Migration requires manual reconciliation of legacy PROCESSING outbox events before continuing';
  END IF;
END
$$;

-- Convert the Outbox column before dropping the legacy enum type.
ALTER TABLE "outbox_events"
  ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "outbox_events"
  ALTER COLUMN "status" TYPE "OutboxEventStatus_new"
  USING ("status"::text::"OutboxEventStatus_new");

DROP TYPE "OutboxEventStatus";

ALTER TYPE "OutboxEventStatus_new" RENAME TO "OutboxEventStatus";

ALTER TABLE "outbox_events"
  ALTER COLUMN "status" SET DEFAULT 'PENDING';

ALTER TABLE "leads"
  ALTER COLUMN "city" SET NOT NULL,
  ALTER COLUMN "annual_electricity_consumption_kwh" SET NOT NULL;

-- Lead integrity.
ALTER TABLE "leads"
  ADD CONSTRAINT "leads_annual_consumption_positive"
    CHECK ("annual_electricity_consumption_kwh" > 0),
  ADD CONSTRAINT "leads_request_fingerprint_format"
    CHECK ("request_fingerprint" ~ '^[0-9a-f]{64}$');

-- Follow-up task completion timestamp must match its status.
ALTER TABLE "follow_up_tasks"
  ADD CONSTRAINT "follow_up_tasks_completion_timestamp_consistent"
    CHECK (
      ("status" = 'COMPLETED') = ("completed_at" IS NOT NULL)
    );

-- Outbox integrity.
ALTER TABLE "outbox_events"
  ADD CONSTRAINT "outbox_events_dispatch_lease_consistent"
    CHECK (
      (
        "status"::text = 'DISPATCHING'
        AND "locked_at" IS NOT NULL
        AND "lease_token" IS NOT NULL
      )
      OR
      (
        "status"::text <> 'DISPATCHING'
        AND "locked_at" IS NULL
        AND "lease_token" IS NULL
      )
    ),
  ADD CONSTRAINT "outbox_events_processed_timestamp_consistent"
    CHECK (
      ("status"::text IN ('SUCCEEDED', 'FAILED'))
      = ("processed_at" IS NOT NULL)
    ),
  ADD CONSTRAINT "outbox_events_retry_timestamp_only_pending"
    CHECK (
      "next_attempt_at" IS NULL
      OR "status"::text = 'PENDING'
    ),
  ADD CONSTRAINT "outbox_events_active_attempts_positive"
    CHECK (
      "status"::text NOT IN ('DISPATCHING', 'AWAITING_CALLBACK')
      OR "attempts" >= 1
    );

-- Add fields required by the current automation execution model.
ALTER TABLE "automation_executions"
  ADD COLUMN "dispatched_at" TIMESTAMPTZ(6),
  ADD COLUMN "callback_deadline_at" TIMESTAMPTZ(6),
  ADD COLUMN "callback_fingerprint" CHAR(64);

-- Automation execution integrity.
ALTER TABLE "automation_executions"
  ADD CONSTRAINT "automation_executions_finished_timestamp_consistent"
    CHECK (
      ("status" = 'STARTED') = ("finished_at" IS NULL)
    ),
  ADD CONSTRAINT "automation_executions_callback_requires_dispatch"
    CHECK (
      "callback_deadline_at" IS NULL
      OR "dispatched_at" IS NOT NULL
    ),
  ADD CONSTRAINT "automation_executions_callback_fingerprint_format"
    CHECK (
      "callback_fingerprint" IS NULL
      OR "callback_fingerprint" ~ '^[0-9a-f]{64}$'
    ),
  ADD CONSTRAINT "automation_executions_callback_fingerprint_terminal"
    CHECK (
      "callback_fingerprint" IS NULL
      OR "status" IN ('SUCCEEDED', 'FAILED')
    );

-- Email timestamps must reflect provider acceptance.
ALTER TABLE "email_deliveries"
  ADD CONSTRAINT "email_deliveries_sent_timestamp_consistent"
    CHECK (
      (
        "status" IN ('SENT', 'DELIVERED', 'BOUNCED')
      ) = (
        "sent_at" IS NOT NULL
      )
    );

-- Index required by callback timeout processing.
CREATE INDEX "idx_automation_executions_status_callback_deadline"
  ON "automation_executions"("status", "callback_deadline_at");

COMMIT;
