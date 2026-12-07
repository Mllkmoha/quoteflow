import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const baseUrl = (
  process.env.QUOTE_TEST_BASE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

const rateLimitSecret = process.env.QUOTE_RATE_LIMIT_SECRET;

const testKeys = [];
let admin;
let rateLimitKeyHash;

function createPayload() {
  const idempotencyKey = randomUUID();
  testKeys.push(idempotencyKey);

  return {
    idempotencyKey,
    name: "  QuoteFlow API Test  ",
    email: "  QUOTEFLOW-API-TEST@EXAMPLE.COM  ",
    phone: "+491234567890",
    city: "Berlin",
    postcode: "10115",
    propertyType: "DETACHED_HOUSE",
    annualElectricityConsumptionKwh: 5100,
    monthlyElectricityBill: 120,
  };
}

async function postJson(payload) {
  return fetch(`${baseUrl}/api/quote-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

async function resetRateLimit() {
  await admin.$executeRaw`
    DELETE FROM "quote_request_rate_limits"
    WHERE "key_hash" = ${rateLimitKeyHash}
  `;
}

async function assertOneLeadAndActivity(idempotencyKey) {
  const lead = await admin.lead.findUnique({
    where: { idempotency_key: idempotencyKey },
  });

  assert.ok(lead, "Expected the lead to exist");
  assert.equal(lead.name, "QuoteFlow API Test");
  assert.equal(lead.email, "quoteflow-api-test@example.com");
  assert.equal(lead.status, "NEW");
  assert.equal(lead.source, "WEBSITE");

  const activityCount = await admin.activity.count({
    where: { leadId: lead.id },
  });

  assert.equal(activityCount, 1, "Expected exactly one activity");
}

before(async () => {
  if (!process.env.DATABASE_URL_ADMIN) {
    throw new Error("DATABASE_URL_ADMIN is not configured.");
  }

  if (!rateLimitSecret || !/^[a-f0-9]{64}$/i.test(rateLimitSecret)) {
    throw new Error("QUOTE_RATE_LIMIT_SECRET is missing or invalid.");
  }

  admin = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL_ADMIN,
      max: 2,
      connectionTimeoutMillis: 5000,
    }),
  });

  await admin.$connect();

  rateLimitKeyHash = createHmac("sha256", rateLimitSecret)
    .update("127.0.0.1")
    .digest("hex");

  let response;

  try {
    response = await fetch(`${baseUrl}/quote`, {
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new Error(
      `Cannot reach ${baseUrl}. Start the development server with npm run dev.`,
    );
  }

  assert.equal(
    response.status,
    200,
    `Expected ${baseUrl}/quote to return HTTP 200`,
  );
});

beforeEach(async () => {
  // Each test starts with a clean local rate-limit bucket.
  await resetRateLimit();
});

after(async () => {
  if (!admin) return;

  try {
    if (testKeys.length > 0) {
      const leads = await admin.lead.findMany({
        where: { idempotency_key: { in: testKeys } },
        select: { id: true },
      });

      const leadIds = leads.map((lead) => lead.id);

      if (leadIds.length > 0) {
        await admin.activity.deleteMany({
          where: { leadId: { in: leadIds } },
        });
      }

      await admin.lead.deleteMany({
        where: { idempotency_key: { in: testKeys } },
      });
    }

    if (rateLimitKeyHash) {
      await resetRateLimit();
    }

    console.log("Test database cleanup completed.");
  } finally {
    await admin.$disconnect();
  }
});

test("creates a lead, replays identical requests, and rejects conflicting data", async () => {
  const payload = createPayload();

  const first = await postJson(payload);
  assert.equal(first.status, 201);

  const replay = await postJson(payload);
  assert.equal(replay.status, 200);

  const conflict = await postJson({
    ...payload,
    city: "Hamburg",
  });
  assert.equal(conflict.status, 409);

  await assertOneLeadAndActivity(payload.idempotencyKey);
});

test("rejects invalid quote details", async () => {
  const payload = {
    ...createPayload(),
    annualElectricityConsumptionKwh: 0,
  };

  const response = await postJson(payload);

  assert.equal(response.status, 422);

  const body = await response.json();
  assert.equal(body.error, "Please check the submitted quote details.");
  assert.ok(Array.isArray(body.issues));
});

test("rejects unsupported content types", async () => {
  const response = await fetch(`${baseUrl}/api/quote-requests`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "{}",
  });

  assert.equal(response.status, 415);
});

test("rejects malformed JSON", async () => {
  const response = await fetch(`${baseUrl}/api/quote-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{invalid json",
  });

  assert.equal(response.status, 400);
});

test("rejects request bodies larger than 8 KB", async () => {
  const response = await fetch(`${baseUrl}/api/quote-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "x".repeat(8193),
  });

  assert.equal(response.status, 413);
});

test("handles five concurrent submissions with the same idempotency key", async () => {
  const payload = createPayload();

  const responses = await Promise.all(
    Array.from({ length: 5 }, () => postJson(payload)),
  );

  const statuses = responses
    .map((response) => response.status)
    .sort((a, b) => a - b);

  assert.deepEqual(statuses, [200, 200, 200, 200, 201]);

  await assertOneLeadAndActivity(payload.idempotencyKey);
});

test("allows five requests and rejects the sixth with HTTP 429", async () => {
  const payload = createPayload();

  const statuses = [];

  for (let index = 0; index < 5; index += 1) {
    const response = await postJson(payload);
    statuses.push(response.status);
  }

  assert.deepEqual(statuses, [201, 200, 200, 200, 200]);

  const rejected = await postJson(payload);

  assert.equal(rejected.status, 429);
  assert.equal(rejected.headers.get("retry-after"), "180");
});
