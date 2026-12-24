import "server-only";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const OUTBOX_STATUSES = [
  "PENDING",
  "DISPATCHING",
  "AWAITING_CALLBACK",
  "SUCCEEDED",
  "FAILED",
] as const;

const EXECUTION_STATUSES = [
  "STARTED",
  "SUCCEEDED",
  "FAILED",
] as const;

const EMAIL_DELIVERY_STATUSES = [
  "PENDING",
  "SENT",
  "DELIVERED",
  "BOUNCED",
  "FAILED",
  "SUPPRESSED",
] as const;

const EMAIL_DELIVERY_FILTERS = [
  "All",
  ...EMAIL_DELIVERY_STATUSES,
  "NOT_TRACKED",
] as const;

const PAGE_SIZES = [10, 20, 30, 50] as const;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type OutboxStatus = (typeof OUTBOX_STATUSES)[number];
type ExecutionStatus = (typeof EXECUTION_STATUSES)[number];
type EmailDeliveryState = (typeof EMAIL_DELIVERY_STATUSES)[number];

type AutomationPageInput = {
  search?: string;
  statusFilter?: string;
  eventTypeFilter?: string;
  emailStatusFilter?: string;
  includeDeleted?: string;
  sortDirection?: string;
  page?: string;
  pageSize?: string;
};

type StatusCountGroup<TStatus extends string> = {
  status: TStatus;
  _count: {
    _all: number;
  };
};

function parseChoice<const T extends readonly string[]>(
  value: unknown,
  choices: T,
  fallback: T[number],
): T[number] {
  if (
    typeof value === "string" &&
    (choices as readonly string[]).includes(value)
  ) {
    return value as T[number];
  }

  return fallback;
}

function parsePositiveInteger(value: unknown, fallback: number) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return fallback;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : fallback;
}

function parseText(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function countByStatus<TStatus extends string>(
  groups: readonly StatusCountGroup<TStatus>[],
  statuses: readonly TStatus[],
): Record<TStatus, number> {
  const counts = Object.fromEntries(
    statuses.map((status) => [status, 0]),
  ) as Record<TStatus, number>;

  for (const group of groups) {
    counts[group.status] = group._count._all;
  }

  return counts;
}

export async function getAutomationPage(input: AutomationPageInput = {}) {
  const session = await auth();
  const email = session?.user?.email?.trim();

  if (!email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!user) {
    redirect("/login");
  }

  const search = parseText(input.search, 120);

  const statusFilter = parseChoice(
    input.statusFilter,
    ["All", ...OUTBOX_STATUSES] as const,
    "All",
  );

  const eventTypeFilter =
    parseText(input.eventTypeFilter, 100) || "All";

  const emailStatusFilter = parseChoice(
    input.emailStatusFilter,
    EMAIL_DELIVERY_FILTERS,
    "All",
  );

  const includeDeleted = input.includeDeleted === "true";

  const sortDirection = parseChoice(
    input.sortDirection,
    ["asc", "desc"] as const,
    "desc",
  );

  const requestedPage = Math.min(
    parsePositiveInteger(input.page, 1),
    100_000,
  );

  const pageSizeInput = parsePositiveInteger(input.pageSize, 10);
  const pageSize = PAGE_SIZES.includes(
    pageSizeInput as (typeof PAGE_SIZES)[number],
  )
    ? pageSizeInput
    : 10;

  const visibilityWhere: Prisma.OutboxEventWhereInput = {
    lead: { is: { deleted_at: null } },
  };

  const filters: Prisma.OutboxEventWhereInput[] = includeDeleted
    ? []
    : [visibilityWhere];

  if (statusFilter !== "All") {
    filters.push({ status: statusFilter });
  }

  if (eventTypeFilter !== "All") {
    filters.push({ event_type: eventTypeFilter });
  }

  if (emailStatusFilter === "NOT_TRACKED") {
    filters.push({ emailDeliveries: { none: {} } });
  } else if (emailStatusFilter !== "All") {
    filters.push({
      emailDeliveries: {
        some: { status: emailStatusFilter },
      },
    });
  }

  if (search) {
    const searchConditions: Prisma.OutboxEventWhereInput[] = [
      {
        event_type: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        lead: {
          is: {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      },
      {
        lead: {
          is: {
            email: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      },
      {
        lead: {
          is: {
            city: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      },
    ];

    if (UUID_PATTERN.test(search)) {
      searchConditions.push(
        { id: search },
        { leadId: search },
      );
    }

    filters.push({ OR: searchConditions });
  }

  const where: Prisma.OutboxEventWhereInput =
    filters.length > 0 ? { AND: filters } : {};

  const [
    companySetting,
    eventStatusGroups,
    executionStatusGroups,
    emailDeliveryStatusGroups,
    eventsWithoutEmailDelivery,
    eventTypeRows,
    totalFiltered,
  ] = await Promise.all([
    prisma.companySetting.findUnique({
      where: { id: 1 },
      select: { timezone: true },
    }),

    prisma.outboxEvent.groupBy({
      by: ["status"],
      where: includeDeleted ? undefined : visibilityWhere,
      _count: { _all: true },
    }),

    prisma.automationExecution.groupBy({
      by: ["status"],
      where: includeDeleted
        ? undefined
        : {
            outboxEvent: {
              is: {
                lead: { is: { deleted_at: null } },
              },
            },
          },
      _count: { _all: true },
    }),

    prisma.emailDelivery.groupBy({
      by: ["status"],
      where: includeDeleted
        ? undefined
        : {
            outboxEvent: {
              is: {
                lead: { is: { deleted_at: null } },
              },
            },
          },
      _count: { _all: true },
    }),

    prisma.outboxEvent.count({
      where: includeDeleted
        ? { emailDeliveries: { none: {} } }
        : {
            AND: [
              visibilityWhere,
              { emailDeliveries: { none: {} } },
            ],
          },
    }),

    prisma.outboxEvent.findMany({
      where: includeDeleted ? undefined : visibilityWhere,
      select: { event_type: true },
      distinct: ["event_type"],
      orderBy: { event_type: "asc" },
    }),

    prisma.outboxEvent.count({ where }),
  ]);

  const eventCounts = countByStatus<OutboxStatus>(
    eventStatusGroups,
    OUTBOX_STATUSES,
  );

  const executionCounts = countByStatus<ExecutionStatus>(
    executionStatusGroups,
    EXECUTION_STATUSES,
  );

  const emailDeliveryCounts = countByStatus<EmailDeliveryState>(
    emailDeliveryStatusGroups,
    EMAIL_DELIVERY_STATUSES,
  );

  const totalEvents = Object.values(eventCounts).reduce(
    (total, count) => total + count,
    0,
  );

  const pageCount = Math.max(
    1,
    Math.ceil(totalFiltered / pageSize),
  );

  const page = Math.min(requestedPage, pageCount);

  const events = await prisma.outboxEvent.findMany({
    where,
    orderBy: [
      { created_at: sortDirection },
      { id: sortDirection },
    ],
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      leadId: true,
      event_type: true,
      status: true,
      attempts: true,
      next_attempt_at: true,
      processed_at: true,
      created_at: true,
      updated_at: true,

      lead: {
        select: {
          id: true,
          name: true,
          email: true,
          city: true,
          status: true,
          deleted_at: true,
        },
      },

      automations: {
        orderBy: [
          { attempt_number: "desc" },
          { id: "desc" },
        ],
        select: {
          id: true,
          attempt_number: true,
          status: true,
          started_at: true,
          finished_at: true,
          dispatched_at: true,
          callback_deadline_at: true,
          error_message: true,
          created_at: true,
        },
      },

      emailDeliveries: {
        orderBy: [
          { created_at: "desc" },
          { id: "desc" },
        ],
        select: {
          id: true,
          email_type: true,
          status: true,
          provider_message_id: true,
          error_code: true,
          sent_at: true,
          created_at: true,
          updated_at: true,
        },
      },
    },
  });

  return {
    timezone: companySetting?.timezone ?? "Europe/Berlin",

    summary: {
      totalEvents,
      events: eventCounts,
      executions: executionCounts,
      emailDeliveries: emailDeliveryCounts,
      eventsWithoutEmailDelivery,
    },

    events: events.map((event) => ({
      id: event.id,
      leadId: event.leadId,
      eventType: event.event_type,
      status: event.status,
      attempts: event.attempts,
      nextAttemptAt: event.next_attempt_at?.toISOString() ?? null,
      processedAt: event.processed_at?.toISOString() ?? null,
      createdAt: event.created_at.toISOString(),
      updatedAt: event.updated_at.toISOString(),

      lead: {
        id: event.lead.id,
        name: event.lead.name,
        email: event.lead.email,
        city: event.lead.city,
        status: event.lead.status,
        isDeleted: event.lead.deleted_at !== null,
      },

      executions: event.automations.map((execution) => ({
        id: execution.id,
        attemptNumber: execution.attempt_number,
        status: execution.status,
        startedAt: execution.started_at.toISOString(),
        finishedAt: execution.finished_at?.toISOString() ?? null,
        dispatchedAt: execution.dispatched_at?.toISOString() ?? null,
        callbackDeadlineAt:
          execution.callback_deadline_at?.toISOString() ?? null,
        errorMessage: execution.error_message,
        createdAt: execution.created_at.toISOString(),
      })),

      emailDeliveries: event.emailDeliveries.map((delivery) => ({
        id: delivery.id,
        emailType: delivery.email_type,
        status: delivery.status,
        providerMessageId: delivery.provider_message_id,
        errorCode: delivery.error_code,
        sentAt: delivery.sent_at?.toISOString() ?? null,
        createdAt: delivery.created_at.toISOString(),
        updatedAt: delivery.updated_at.toISOString(),
      })),
    })),

    eventTypeOptions: eventTypeRows.map((row) => row.event_type),
    emailStatusFilter,
    includeDeleted,

    totalFiltered,
    page,
    pageSize,
    pageCount,
    search,
    statusFilter,
    eventTypeFilter,
    sortDirection,
  };
}
