import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  quoteRequestSchema,
  type QuoteRequestInput,
} from "@/lib/quote-requests/schema";
import { consumeQuoteRequestToken } from "@/lib/quote-requests/rate-limit";


const MAX_BODY_BYTES = 8 * 1024;
const RATE_LIMIT_RETRY_AFTER_SECONDS = 180;

const TRUSTED_IP_HEADERS = new Set([
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
]);

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: HeadersInit,
) {
  const headers = new Headers(extraHeaders);
  headers.set("Cache-Control", "no-store");

  return Response.json(body, { status, headers });
}

/**
 * In production, configure this only to a header overwritten by a trusted
 * reverse proxy. The proxy must not preserve a client-supplied value.
 *
 * Comma-separated forwarding chains are rejected to avoid guessing which
 * address in the chain is trustworthy.
 */
function getTrustedClientIp(request: Request): string | null {
  const configuredHeader = process.env.QUOTE_TRUSTED_CLIENT_IP_HEADER
    ?.trim()
    .toLowerCase();

  if (!configuredHeader) {
    return process.env.NODE_ENV === "development" ? "127.0.0.1" : null;
  }

  if (!TRUSTED_IP_HEADERS.has(configuredHeader)) {
    return null;
  }

  const value = request.headers.get(configuredHeader)?.trim();

  if (!value || value.includes(",")) {
    return null;
  }

  return isIP(value) !== 0 ? value : null;
}

type JsonBodyResult =
  | { success: true; value: unknown }
  | { success: false; tooLarge: boolean };

async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const contentLength = request.headers.get("content-length");

  if (contentLength !== null) {
    const declaredLength = Number(contentLength);

    if (
      Number.isFinite(declaredLength) &&
      declaredLength > MAX_BODY_BYTES
    ) {
      return { success: false, tooLarge: true };
    }
  }

  const reader = request.body?.getReader();

  if (!reader) {
    return { success: false, tooLarge: false };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { success: false, tooLarge: true };
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  try {
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);

    return {
      success: true,
      value: JSON.parse(text) as unknown,
    };
  } catch {
    return { success: false, tooLarge: false };
  }
}

function createRequestFingerprint(input: QuoteRequestInput): string {
  const canonicalPayload = {
    name: input.name,
    email: input.email,
    phone: input.phone,
    city: input.city,
    postcode: input.postcode,
    propertyType: input.propertyType,
    annualElectricityConsumptionKwh:
      input.annualElectricityConsumptionKwh,
    monthlyElectricityBill: input.monthlyElectricityBill ?? null,
  };

  return createHash("sha256")
    .update(JSON.stringify(canonicalPayload))
    .digest("hex");
}

type SubmissionResult = "created" | "replayed" | "conflict";

async function persistQuoteRequest(
  input: QuoteRequestInput,
  fingerprint: string,
): Promise<SubmissionResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.lead.findUnique({
        where: { idempotency_key: input.idempotencyKey },
        select: { request_fingerprint: true },
      });

      if (existing) {
        return existing.request_fingerprint === fingerprint
          ? "replayed"
          : "conflict";
      }

      const lead = await tx.lead.create({
        data: {
          name: input.name,
          email: input.email,
          phone: input.phone,
          city: input.city,
          postcode: input.postcode,
          property_type: input.propertyType,
          annual_electricity_consumption_kwh:
            input.annualElectricityConsumptionKwh,
          monthly_electricity_bill: input.monthlyElectricityBill ?? null,
          status: "NEW",
          source: "WEBSITE",
          idempotency_key: input.idempotencyKey,
          request_fingerprint: fingerprint,
        },
        select: { id: true },
      });

      const eventId = randomUUID();
      const occurredAt = new Date().toISOString();

      await tx.outboxEvent.create({
        data: {
          id: eventId,
          leadId: lead.id,
          event_type: "QUOTE_REQUEST_RECEIVED",
          payload: {
            eventId,
            leadId: lead.id,
            eventType: "QUOTE_REQUEST_RECEIVED",
            occurredAt,
          },
        },
      });

      await tx.activity.create({
        data: {
          leadId: lead.id,
          userId: null,
          type: "QUOTE_REQUEST_RECEIVED",
          description:
            "Customer submitted a residential solar quote request through the website.",
          metadata: {
            source: "WEBSITE",
            propertyType: input.propertyType,
            annualElectricityConsumptionKwh:
              input.annualElectricityConsumptionKwh,
          },
        },
      });

      return "created";
    });
  } catch (error) {
    if (
      !(
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      )
    ) {
      throw error;
    }

    // A concurrent request may have inserted the same idempotency key first.
    const existing = await prisma.lead.findUnique({
      where: { idempotency_key: input.idempotencyKey },
      select: { request_fingerprint: true },
    });

    if (!existing) throw error;

    return existing.request_fingerprint === fingerprint
      ? "replayed"
      : "conflict";
  }
}

export async function POST(request: Request) {
  const clientIp = getTrustedClientIp(request);

  if (!clientIp) {
    return jsonResponse(
      { error: "Quote requests are temporarily unavailable." },
      503,
    );
  }

  let allowed: boolean;

  try {
    allowed = await consumeQuoteRequestToken(clientIp);
  } catch (error) {
    console.error("[quote-requests] Rate limiter unavailable.", error);

    return jsonResponse(
      { error: "Quote requests are temporarily unavailable." },
      503,
    );
  }

  if (!allowed) {
    return jsonResponse(
      { error: "Too many requests. Please try again later." },
      429,
      { "Retry-After": String(RATE_LIMIT_RETRY_AFTER_SECONDS) },
    );
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    return jsonResponse(
      { error: "Content-Type must be application/json." },
      415,
    );
  }

  const body = await readJsonBody(request);

  if (!body.success) {
    return jsonResponse(
      {
        error: body.tooLarge
          ? "Request body is too large."
          : "Request body must contain valid JSON.",
      },
      body.tooLarge ? 413 : 400,
    );
  }

  const parsed = quoteRequestSchema.safeParse(body.value);

  if (!parsed.success) {
    return jsonResponse(
      {
        error: "Please check the submitted quote details.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      422,
    );
  }

  const fingerprint = createRequestFingerprint(parsed.data);

  try {
    const result = await persistQuoteRequest(parsed.data, fingerprint);

    if (result === "conflict") {
      return jsonResponse(
        {
          error:
            "This request key has already been used with different details.",
        },
        409,
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Your quote request has been received.",
      },
      result === "created" ? 201 : 200,
    );
  } catch (error) {
    console.error("[quote-requests] Failed to persist request.", error);

    return jsonResponse(
      { error: "We could not process your request. Please try again later." },
      503,
    );
  }
}
