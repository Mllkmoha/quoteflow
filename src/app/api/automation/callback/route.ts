import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { z } from "zod";


const callbackSchema = z.object({
  eventId: z.string().uuid(),
  attemptNumber: z.number().int().positive(),
  outcome: z.enum(["SUCCEEDED", "FAILED"]),
  error: z.object({
    code: z.string().trim().min(1).max(80).regex(/^[A-Z0-9_]+$/),
    message: z.string().trim().max(400).optional(),
  }).strict().optional(),
}).strict().superRefine((value, context) => {
  if (value.outcome === "FAILED" && !value.error) {
    context.addIssue({
      code: "custom",
      path: ["error"],
      message: "A failure code is required.",
    });
  }

  if (value.outcome === "SUCCEEDED" && value.error) {
    context.addIssue({
      code: "custom",
      path: ["error"],
      message: "Successful callbacks cannot include an error.",
    });
  }
});

type CallbackInput = z.infer<typeof callbackSchema>;

type LockedEvent = {
  id: string;
  event_type: string;
  status: string;
  attempts: number;
};

type LockedExecution = {
  status: string;
  callback_fingerprint: string | null;
};

function response(body: Record<string, unknown>, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function authorized(request: Request) {
  const expected = process.env.QUOTE_AUTOMATION_CALLBACK_SECRET;
  const supplied = request.headers.get("x-quoteflow-callback-secret");

  if (!expected || !supplied) return false;

  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);

  return a.length === b.length && timingSafeEqual(a, b);
}

function envInt(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

function retryAt(attempt: number) {
  const base = envInt("OUTBOX_RETRY_BASE_MS", 30_000);
  const maximum = envInt("OUTBOX_RETRY_MAX_MS", 3_600_000);
  const jitter = envInt("OUTBOX_RETRY_JITTER_MS", 5_000);

  const delay = Math.min(maximum, base * 2 ** Math.min(attempt - 1, 20));
  return new Date(Date.now() + delay + randomInt(0, jitter + 1));
}

function fingerprint(input: CallbackInput) {
  const canonical = {
    outcome: input.outcome,
    error: input.error
      ? {
          code: input.error.code,
          message: input.error.message ?? null,
        }
      : null,
  };

  return createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("hex");
}

async function saveCallback(input: CallbackInput, hash: string) {
  return prisma.$transaction(async (tx) => {
    const events = await tx.$queryRaw<LockedEvent[]>`
      SELECT id::text AS id, event_type, status::text AS status, attempts
      FROM outbox_events
      WHERE id = ${input.eventId}::uuid
      FOR UPDATE
    `;

    const event = events[0];
    if (!event) return "not_found" as const;
    if (event.event_type !== "QUOTE_REQUEST_RECEIVED") {
      return "conflict" as const;
    }

    const executions = await tx.$queryRaw<LockedExecution[]>`
      SELECT status::text AS status, callback_fingerprint
      FROM automation_executions
      WHERE outbox_event_id = ${input.eventId}::uuid
        AND attempt_number = ${input.attemptNumber}
      FOR UPDATE
    `;

    const execution = executions[0];
    if (!execution) return "not_found" as const;

    if (execution.callback_fingerprint) {
      return execution.callback_fingerprint === hash
        ? "duplicate" as const
        : "conflict" as const;
    }

    if (
      event.attempts !== input.attemptNumber ||
      !["DISPATCHING", "AWAITING_CALLBACK"].includes(event.status) ||
      execution.status !== "STARTED"
    ) {
      return "conflict" as const;
    }

    const now = new Date();
    const permanentErrors = new Set([
      "VALIDATION_ERROR",
      "INVALID_PAYLOAD",
      "UNAUTHORIZED",
      "FORBIDDEN",
      "INVALID_EVENT",
    ]);

    const maxAttempts = envInt("OUTBOX_MAX_ATTEMPTS", 5);
    const retryable =
      input.outcome === "FAILED" &&
      !permanentErrors.has(input.error?.code ?? "");

    const shouldRetry = retryable && event.attempts < maxAttempts;

    const nextStatus =
      input.outcome === "SUCCEEDED"
        ? "SUCCEEDED"
        : shouldRetry
          ? "PENDING"
          : "FAILED";

    const errorMessage = input.error
      ? `${input.error.code}${input.error.message ? `: ${input.error.message}` : ""}`.slice(0, 500)
      : null;

    await tx.automationExecution.update({
      where: {
        outboxEventId_attempt_number: {
          outboxEventId: input.eventId,
          attempt_number: input.attemptNumber,
        },
      },
      data: {
        status: input.outcome,
        finished_at: now,
        callback_fingerprint: hash,
        error_message: errorMessage,
      },
    });

    await tx.outboxEvent.update({
      where: { id: input.eventId },
      data: {
        status: nextStatus,
        processed_at: nextStatus === "PENDING" ? null : now,
        next_attempt_at: shouldRetry ? retryAt(input.attemptNumber) : null,
        locked_at: null,
        lease_token: null,
        updated_at: now,
      },
    });

    return nextStatus;
  });
}

export async function POST(request: Request) {
  if (!process.env.QUOTE_AUTOMATION_CALLBACK_SECRET) {
    return response({ error: "Callback authentication is not configured." }, 503);
  }

  if (!authorized(request)) {
    return response({ error: "Unauthorized." }, 401);
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    return response({ error: "Content-Type must be application/json." }, 415);
  }

  const rawBody = await request.text();

  if (Buffer.byteLength(rawBody, "utf8") > 8 * 1024) {
    return response({ error: "Request body is too large." }, 413);
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return response({ error: "Invalid JSON." }, 400);
  }

  const parsed = callbackSchema.safeParse(body);

  if (!parsed.success) {
    return response({
      error: "Invalid callback payload.",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    }, 422);
  }

  try {
    const result = await saveCallback(parsed.data, fingerprint(parsed.data));

    if (result === "not_found") {
      return response({ error: "Event or execution not found." }, 404);
    }

    if (result === "conflict") {
      return response({ error: "Callback conflicts with the current execution." }, 409);
    }

    if (result === "duplicate") {
      return response({ success: true, duplicate: true }, 200);
    }

    return response({
      success: true,
      duplicate: false,
      eventStatus: result,
    }, 200);
  } catch (error) {
    console.error("[automation-callback] Failed to persist callback.", error);
    return response({ error: "Could not record callback." }, 500);
  }
}
