BEGIN;

CREATE TABLE "quote_request_rate_limits" (
  "key_hash" CHAR(64) NOT NULL,
  "tokens" DECIMAL(12, 8) NOT NULL DEFAULT 5,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_request_allowed" BOOLEAN NOT NULL DEFAULT TRUE,

  CONSTRAINT "quote_request_rate_limits_pkey"
    PRIMARY KEY ("key_hash"),

  CONSTRAINT "quote_request_rate_limits_tokens_range"
    CHECK ("tokens" >= 0 AND "tokens" <= 5)
);

CREATE INDEX "idx_quote_request_rate_limits_updated_at"
  ON "quote_request_rate_limits" ("updated_at");

COMMIT;
