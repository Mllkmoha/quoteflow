import pg from "pg";
import { randomInt, randomUUID } from "node:crypto";

const { Pool } = pg;

const DEFAULTS = {
  maxAttempts: 5,
  retryBaseMs: 30_000,
  retryMaxMs: 3_600_000,
  retryJitterMs: 5_000,
  pollIntervalMs: 1_000,
  dispatchTimeoutMs: 10_000,
  dispatchLeaseMs: 120_000,
  callbackTimeoutMs: 300_000,
  recoveryBatchSize: 20,
};

function positiveInt(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

function loadConfig() {
  const required = [
    "DATABASE_URL",
    "N8N_WEBHOOK_URL",
    "N8N_WEBHOOK_HEADER_NAME",
    "N8N_WEBHOOK_SECRET",
  ];

  const missing = required.filter((key) => !process.env[key]?.trim());

  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }

  const webhookUrl = new URL(process.env.N8N_WEBHOOK_URL);

  if (!["http:", "https:"].includes(webhookUrl.protocol)) {
    throw new Error("N8N_WEBHOOK_URL must use HTTP or HTTPS.");
  }

  if (webhookUrl.pathname.includes("/webhook-test/")) {
    throw new Error("Use the production /webhook/ URL, not /webhook-test/.");
  }

  const isLocal =
    ["localhost", "127.0.0.1"].includes(webhookUrl.hostname);

  if (process.env.NODE_ENV === "production" &&
      webhookUrl.protocol !== "https:" && !isLocal) {
    throw new Error("Production webhook URLs must use HTTPS.");
  }

  const headerName = process.env.N8N_WEBHOOK_HEADER_NAME.trim();

  if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(headerName)) {
    throw new Error("N8N_WEBHOOK_HEADER_NAME is invalid.");
  }

  return {
    databaseUrl: process.env.DATABASE_URL,
    webhookUrl,
    headerName,
    webhookSecret: process.env.N8N_WEBHOOK_SECRET,
    maxAttempts: positiveInt("OUTBOX_MAX_ATTEMPTS", DEFAULTS.maxAttempts),
    retryBaseMs: positiveInt("OUTBOX_RETRY_BASE_MS", DEFAULTS.retryBaseMs),
    retryMaxMs: positiveInt("OUTBOX_RETRY_MAX_MS", DEFAULTS.retryMaxMs),
    retryJitterMs: positiveInt(
      "OUTBOX_RETRY_JITTER_MS",
      DEFAULTS.retryJitterMs,
    ),
    pollIntervalMs: positiveInt(
      "OUTBOX_POLL_INTERVAL_MS",
      DEFAULTS.pollIntervalMs,
    ),
    dispatchTimeoutMs: positiveInt(
      "OUTBOX_DISPATCH_TIMEOUT_MS",
      DEFAULTS.dispatchTimeoutMs,
    ),
    dispatchLeaseMs: positiveInt(
      "OUTBOX_DISPATCH_LEASE_MS",
      DEFAULTS.dispatchLeaseMs,
    ),
    callbackTimeoutMs: positiveInt(
      "OUTBOX_CALLBACK_TIMEOUT_MS",
      DEFAULTS.callbackTimeoutMs,
    ),
    recoveryBatchSize: DEFAULTS.recoveryBatchSize,
  };
}

const config = loadConfig();

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 2,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
  application_name: "quoteflow-outbox-worker",
});

pool.on("error", () => {
  console.error("[outbox-worker] Unexpected idle database connection error.");
});

function log(event, details = {}) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    component: "quoteflow-outbox-worker",
    event,
    ...details,
  }));
}

async function transaction(callback) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

function retryDate(attemptNumber) {
  const exponent = Math.min(Math.max(attemptNumber - 1, 0), 20);
  const exponential = Math.min(
    config.retryMaxMs,
    config.retryBaseMs * 2 ** exponent,
  );
  const jitter = randomInt(0, config.retryJitterMs + 1);

  return new Date(
    Date.now() + Math.min(config.retryMaxMs, exponential + jitter),
  );
}

async function scheduleFailedAttempt(
  client,
  event,
  attempt,
  errorCode,
  retryable,
) {
  const canRetry =
    retryable &&
    event.attempts < config.maxAttempts;

  const nextStatus = canRetry ? "PENDING" : "FAILED";
  const now = new Date();
  const nextAttemptAt = canRetry
    ? retryDate(event.attempts)
    : null;

  if (attempt?.status === "STARTED") {
    await client.query(
      `UPDATE automation_executions
       SET status = 'FAILED',
           finished_at = $3,
           error_message = $4
       WHERE outbox_event_id = $1::uuid
         AND attempt_number = $2
         AND status = 'STARTED'`,
      [event.id, event.attempts, now, errorCode],
    );
  }

  await client.query(
    `UPDATE outbox_events
     SET status = $2::"OutboxEventStatus",
         processed_at = $3,
         next_attempt_at = $4,
         locked_at = NULL,
         lease_token = NULL,
         updated_at = $5
     WHERE id = $1::uuid`,
    [
      event.id,
      nextStatus,
      canRetry ? null : now,
      nextAttemptAt,
      now,
    ],
  );

  return nextStatus;
}

async function claimNextEvent() {
  return transaction(async (client) => {
    const result = await client.query(
      `SELECT
         e.id::text AS id,
         e.lead_id::text AS lead_id,
         e.event_type,
         e.payload,
         e.attempts,
         e.created_at
       FROM outbox_events AS e
       INNER JOIN leads AS l ON l.id = e.lead_id
       WHERE e.status = 'PENDING'
         AND (e.next_attempt_at IS NULL OR e.next_attempt_at <= NOW())
         AND l.deleted_at IS NULL
       ORDER BY e.created_at ASC
       LIMIT 1
       FOR UPDATE OF e SKIP LOCKED`,
    );

    const event = result.rows[0];
    if (!event) return null;

    const attemptNumber = event.attempts + 1;
    const leaseToken = randomUUID();

    const updated = await client.query(
      `UPDATE outbox_events
       SET status = 'DISPATCHING',
           attempts = $2,
           locked_at = NOW(),
           lease_token = $3::uuid,
           next_attempt_at = NULL,
           updated_at = NOW()
       WHERE id = $1::uuid
         AND status = 'PENDING'
         AND attempts = $4
       RETURNING id`,
      [event.id, attemptNumber, leaseToken, event.attempts],
    );

    if (updated.rowCount !== 1) {
      throw new Error("Could not acquire Outbox event ownership.");
    }

    await client.query(
      `INSERT INTO automation_executions (
         id,
         outbox_event_id,
         attempt_number,
         status
       )
       VALUES ($1::uuid, $2::uuid, $3, 'STARTED')`,
      [randomUUID(), event.id, attemptNumber],
    );

    return {
      ...event,
      attempts: attemptNumber,
      attemptNumber,
      leaseToken,
    };
  });
}

function createDispatchPayload(event) {
  const payload = event.payload;

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("INVALID_EVENT_PAYLOAD");
  }

  if (
    payload.eventId !== event.id ||
    payload.leadId !== event.lead_id ||
    payload.eventType !== event.event_type ||
    event.event_type !== "QUOTE_REQUEST_RECEIVED" ||
    typeof payload.occurredAt !== "string" ||
    !Number.isFinite(Date.parse(payload.occurredAt))
  ) {
    throw new Error("INVALID_EVENT_PAYLOAD");
  }

  return {
    eventId: event.id,
    leadId: event.lead_id,
    eventType: event.event_type,
    occurredAt: new Date(payload.occurredAt).toISOString(),
    attemptNumber: event.attemptNumber,
  };
}

async function acknowledgeAccepted(event) {
  return transaction(async (client) => {
    const events = await client.query(
      `SELECT status::text AS status,
              attempts,
              lease_token::text AS lease_token
       FROM outbox_events
       WHERE id = $1::uuid
       FOR UPDATE`,
      [event.id],
    );

    const current = events.rows[0];

    if (
      !current ||
      current.status !== "DISPATCHING" ||
      current.attempts !== event.attemptNumber ||
      current.lease_token !== event.leaseToken
    ) {
      return false;
    }

    const executions = await client.query(
      `SELECT status::text AS status
       FROM automation_executions
       WHERE outbox_event_id = $1::uuid
         AND attempt_number = $2
       FOR UPDATE`,
      [event.id, event.attemptNumber],
    );

    if (executions.rows[0]?.status !== "STARTED") {
      return false;
    }

    await client.query(
      `UPDATE automation_executions
       SET dispatched_at = NOW(),
           callback_deadline_at =
             NOW() + ($3::double precision * INTERVAL '1 millisecond')
       WHERE outbox_event_id = $1::uuid
         AND attempt_number = $2
         AND status = 'STARTED'`,
      [event.id, event.attemptNumber, config.callbackTimeoutMs],
    );

    await client.query(
      `UPDATE outbox_events
       SET status = 'AWAITING_CALLBACK',
           locked_at = NULL,
           lease_token = NULL,
           updated_at = NOW()
       WHERE id = $1::uuid
         AND status = 'DISPATCHING'
         AND attempts = $2
         AND lease_token = $3::uuid`,
      [event.id, event.attemptNumber, event.leaseToken],
    );

    return true;
  });
}

async function recordDispatchFailure(event, errorCode, retryable) {
  return transaction(async (client) => {
    const events = await client.query(
      `SELECT id::text AS id,
              status::text AS status,
              attempts,
              lease_token::text AS lease_token
       FROM outbox_events
       WHERE id = $1::uuid
       FOR UPDATE`,
      [event.id],
    );

    const current = events.rows[0];

    if (
      !current ||
      current.status !== "DISPATCHING" ||
      current.attempts !== event.attemptNumber ||
      current.lease_token !== event.leaseToken
    ) {
      return false;
    }

    const executions = await client.query(
      `SELECT status::text AS status
       FROM automation_executions
       WHERE outbox_event_id = $1::uuid
         AND attempt_number = $2
       FOR UPDATE`,
      [event.id, event.attemptNumber],
    );

    const attempt = executions.rows[0];

    if (!attempt || attempt.status !== "STARTED") {
      return false;
    }

    const status = await scheduleFailedAttempt(
      client,
      current,
      attempt,
      errorCode,
      retryable,
    );

    log("dispatch_failed", {
      eventId: event.id,
      attemptNumber: event.attemptNumber,
      errorCode,
      nextStatus: status,
    });

    return true;
  });
}

async function dispatchEvent(event) {
  let payload;

  try {
    payload = createDispatchPayload(event);
  } catch {
    await recordDispatchFailure(
      event,
      "INVALID_EVENT_PAYLOAD",
      false,
    );
    return;
  }

  try {
    const response = await fetch(config.webhookUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        [config.headerName]: config.webhookSecret,
      },
      body: JSON.stringify(payload),
      redirect: "manual",
      signal: AbortSignal.timeout(config.dispatchTimeoutMs),
    });

    if (!response.ok) {
      const retryable =
        response.status === 408 ||
        response.status === 425 ||
        response.status === 429 ||
        response.status >= 500;

      await recordDispatchFailure(
        event,
        `N8N_HTTP_${response.status}`,
        retryable,
      );
      return;
    }

    const acknowledged = await acknowledgeAccepted(event);

    if (acknowledged) {
      log("webhook_accepted", {
        eventId: event.id,
        attemptNumber: event.attemptNumber,
        eventStatus: "AWAITING_CALLBACK",
      });
    } else {
      log("acknowledgement_skipped", {
        eventId: event.id,
        attemptNumber: event.attemptNumber,
        reason: "Callback may already have finalized this attempt.",
      });
    }
  } catch (error) {
    const code =
      error?.name === "TimeoutError" || error?.name === "AbortError"
        ? "N8N_WEBHOOK_TIMEOUT"
        : "N8N_NETWORK_ERROR";

    await recordDispatchFailure(event, code, true);
  }
}

async function recoverExpiredDispatchLease() {
  return transaction(async (client) => {
    const result = await client.query(
      `SELECT id::text AS id, attempts
       FROM outbox_events
       WHERE status = 'DISPATCHING'
         AND locked_at <=
           NOW() - ($1::double precision * INTERVAL '1 millisecond')
       ORDER BY locked_at ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
      [config.dispatchLeaseMs],
    );

    const event = result.rows[0];
    if (!event) return null;

    const executions = await client.query(
      `SELECT status::text AS status
       FROM automation_executions
       WHERE outbox_event_id = $1::uuid
         AND attempt_number = $2
       FOR UPDATE`,
      [event.id, event.attempts],
    );

    const attempt = executions.rows[0];

    if (!attempt || attempt.status !== "STARTED") {
      await client.query(
        `UPDATE outbox_events
         SET status = 'FAILED',
             processed_at = NOW(),
             next_attempt_at = NULL,
             locked_at = NULL,
             lease_token = NULL,
             updated_at = NOW()
         WHERE id = $1::uuid`,
        [event.id],
      );

      return { id: event.id, status: "FAILED" };
    }

    const status = await scheduleFailedAttempt(
      client,
      event,
      attempt,
      "DISPATCH_LEASE_EXPIRED",
      true,
    );

    return { id: event.id, status };
  });
}

async function recoverExpiredCallback() {
  return transaction(async (client) => {
    const result = await client.query(
      `SELECT e.id::text AS id, e.attempts
       FROM outbox_events AS e
       INNER JOIN automation_executions AS x
         ON x.outbox_event_id = e.id
        AND x.attempt_number = e.attempts
       WHERE e.status = 'AWAITING_CALLBACK'
         AND x.status = 'STARTED'
         AND x.callback_deadline_at IS NOT NULL
         AND x.callback_deadline_at <= NOW()
       ORDER BY x.callback_deadline_at ASC
       LIMIT 1
       FOR UPDATE OF e SKIP LOCKED`,
    );

    const event = result.rows[0];
    if (!event) return null;

    const executions = await client.query(
      `SELECT status::text AS status
       FROM automation_executions
       WHERE outbox_event_id = $1::uuid
         AND attempt_number = $2
       FOR UPDATE`,
      [event.id, event.attempts],
    );

    const attempt = executions.rows[0];

    if (!attempt || attempt.status !== "STARTED") {
      return null;
    }

    const status = await scheduleFailedAttempt(
      client,
      event,
      attempt,
      "CALLBACK_TIMEOUT",
      true,
    );

    return { id: event.id, status };
  });
}

async function recoverExpiredEvents() {
  for (let index = 0; index < config.recoveryBatchSize; index += 1) {
    const recovered = await recoverExpiredDispatchLease();
    if (!recovered) break;

    log("dispatch_lease_recovered", {
      eventId: recovered.id,
      nextStatus: recovered.status,
    });
  }

  for (let index = 0; index < config.recoveryBatchSize; index += 1) {
    const recovered = await recoverExpiredCallback();
    if (!recovered) break;

    log("callback_timeout_recovered", {
      eventId: recovered.id,
      nextStatus: recovered.status,
    });
  }
}

async function checkOnly() {
  await pool.query("SELECT 1");

  const result = await pool.query(
    `SELECT status::text AS status, COUNT(*)::int AS count
     FROM outbox_events
     GROUP BY status
     ORDER BY status`,
  );

  log("check_passed", {
    database: "connected",
    webhookTarget: `${config.webhookUrl.origin}${config.webhookUrl.pathname}`,
    eventCounts: result.rows,
    mode: "check-only",
    dispatchPerformed: false,
  });
}

async function runOnce() {
  await recoverExpiredEvents();

  const event = await claimNextEvent();

  if (!event) {
    log("no_eligible_events", { mode: "once" });
    return;
  }

  log("event_claimed", {
    eventId: event.id,
    attemptNumber: event.attemptNumber,
  });

  await dispatchEvent(event);
}

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function runContinuously() {
  let stopping = false;

  const stop = () => {
    stopping = true;
    log("shutdown_requested");
  };

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  log("worker_started", {
    pollIntervalMs: config.pollIntervalMs,
    maxAttempts: config.maxAttempts,
  });

  while (!stopping) {
    try {
      await recoverExpiredEvents();

      const event = await claimNextEvent();

      if (event) {
        log("event_claimed", {
          eventId: event.id,
          attemptNumber: event.attemptNumber,
        });

        await dispatchEvent(event);
      } else {
        await sleep(config.pollIntervalMs);
      }
    } catch (error) {
      log("worker_iteration_failed", {
        error: error?.message ?? "Unknown worker error",
      });
      await sleep(config.pollIntervalMs);
    }
  }
}

async function main() {
  const mode = process.argv[2];

  try {
    if (mode === "--check") {
      await checkOnly();
    } else if (mode === "--once") {
      await pool.query("SELECT 1");
      await runOnce();
    } else if (!mode) {
      await pool.query("SELECT 1");
      await runContinuously();
    } else {
      throw new Error("Usage: outbox-worker.mjs [--check|--once]");
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("[outbox-worker] Fatal error:", error?.message ?? error);
  process.exitCode = 1;
});
