import "server-only";

import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";

const CAPACITY = 5;
const REFILL_INTERVAL_SECONDS = 180;

type RateLimitRow = {
  last_request_allowed: boolean;
  tokens: string;
};

export async function consumeQuoteRequestToken(
  clientIp: string,
): Promise<boolean> {
  const secret = process.env.QUOTE_RATE_LIMIT_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("QUOTE_RATE_LIMIT_SECRET is missing or invalid.");
  }

  const normalizedIp = clientIp.trim();

  if (!normalizedIp) {
    throw new Error("A trusted client IP is required.");
  }

  const keyHash = createHmac("sha256", secret)
    .update(normalizedIp)
    .digest("hex");

  const rows = await prisma.$queryRaw<RateLimitRow[]>`
    INSERT INTO "quote_request_rate_limits" AS existing (
      "key_hash",
      "tokens",
      "updated_at",
      "last_request_allowed"
    )
    VALUES (
      ${keyHash},
      ${CAPACITY - 1},
      clock_timestamp(),
      TRUE
    )
    ON CONFLICT ("key_hash")
    DO UPDATE SET
      (
        "tokens",
        "updated_at",
        "last_request_allowed"
      ) = (
        SELECT
          CASE
            WHEN bucket.available >= 1
              THEN bucket.available - 1
            ELSE existing."tokens"
          END,
          CASE
            WHEN bucket.available >= 1
              THEN timestamp.now
            ELSE existing."updated_at"
          END,
          bucket.available >= 1
        FROM (
          SELECT clock_timestamp() AS now
        ) AS timestamp
        CROSS JOIN LATERAL (
          SELECT LEAST(
            ${CAPACITY}::numeric,
            existing."tokens" + GREATEST(
              0::numeric,
              EXTRACT(
                EPOCH FROM (
                  timestamp.now - existing."updated_at"
                )
              )::numeric / ${REFILL_INTERVAL_SECONDS}
            )
          ) AS available
        ) AS bucket
      )
    RETURNING "last_request_allowed", "tokens"
  `;

  if (rows.length !== 1) {
    throw new Error("Rate limit operation returned an unexpected result.");
  }

  return rows[0].last_request_allowed;
}
