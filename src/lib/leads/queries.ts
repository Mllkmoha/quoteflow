import "server-only";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL_SENT",
  "WON",
  "LOST",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

const PAGE_SIZE = 20;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type LeadsQuery = {
  search?: string;
  status?: string;
  page?: number;
};

export type LeadListItem = {
  id: string;
  name: string;
  email: string;
  city: string;
  postcode: string;
  annualConsumptionKwh: number;
  status: LeadStatus;
  createdAt: string;
};

async function requireAuthenticatedUser() {
  const session = await auth();
  const email = session?.user?.email;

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

  return user;
}

function normalizeStatus(value?: string): LeadStatus | undefined {
  if (!value || value === "ALL") return undefined;

  return LEAD_STATUSES.find((status) => status === value);
}

function normalizePage(value?: number): number {
  if (!Number.isSafeInteger(value) || !value || value < 1) return 1;
  return Math.min(value, 1_000_000);
}

export async function getLeadsPage(query: LeadsQuery = {}) {
  await requireAuthenticatedUser();

  const search = query.search?.trim().slice(0, 100) ?? "";
  const status = normalizeStatus(query.status);
  const requestedPage = normalizePage(query.page);

  const conditions = [
    { deleted_at: null },
    ...(status ? [{ status }] : []),
    ...(search
      ? [
          {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { city: { contains: search, mode: "insensitive" as const } },
              { postcode: { contains: search, mode: "insensitive" as const } },
              ...(UUID_PATTERN.test(search) ? [{ id: search }] : []),
            ],
          },
        ]
      : []),
  ];

  const where = { AND: conditions };

  const [total, statusGroups] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.groupBy({
      by: ["status"],
      where: { deleted_at: null },
      _count: { _all: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const leads = await prisma.lead.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      city: true,
      postcode: true,
      annual_electricity_consumption_kwh: true,
      status: true,
      created_at: true,
    },
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const counts = Object.fromEntries(
    LEAD_STATUSES.map((item) => [item, 0]),
  ) as Record<LeadStatus, number>;

  for (const group of statusGroups) {
    counts[group.status] = group._count._all;
  }

  const items: LeadListItem[] = leads.map((lead) => ({
    id: lead.id,
    name: lead.name,
    email: lead.email,
    city: lead.city,
    postcode: lead.postcode,
    annualConsumptionKwh: lead.annual_electricity_consumption_kwh,
    status: lead.status,
    createdAt: lead.created_at.toISOString(),
  }));

  return {
    leads: items,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
    },
    counts,
    filters: {
      search,
      status: (status ?? "ALL") as LeadStatus | "ALL",
    },
  };
}

export async function getLeadDetails(id: string) {
  await requireAuthenticatedUser();

  if (!UUID_PATTERN.test(id)) {
    return null;
  }

  const lead = await prisma.lead.findFirst({
    where: {
      id,
      deleted_at: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      city: true,
      postcode: true,
      property_type: true,
      annual_electricity_consumption_kwh: true,
      monthly_electricity_bill: true,
      status: true,
      source: true,
      created_at: true,
      updated_at: true,
      activities: {
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        select: {
          id: true,
          type: true,
          description: true,
          created_at: true,
          user: {
            select: { name: true },
          },
        },
      },
      leadNotes: {
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        select: {
          id: true,
          content: true,
          created_at: true,
          user: {
            select: { name: true },
          },
        },
      },
      followUpTasks: {
        orderBy: [{ due_at: "asc" }, { id: "asc" }],
        select: {
          id: true,
          title: true,
          description: true,
          due_at: true,
          status: true,
          completed_at: true,
          user: { select: { name: true } },
        },
      },
    },
  });

  if (!lead) return null;

  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    city: lead.city,
    postcode: lead.postcode,
    propertyType: lead.property_type,
    annualConsumptionKwh: lead.annual_electricity_consumption_kwh,
    monthlyElectricityBill: lead.monthly_electricity_bill?.toString() ?? null,
    status: lead.status,
    source: lead.source,
    createdAt: lead.created_at.toISOString(),
    updatedAt: lead.updated_at.toISOString(),
    activities: [
      ...lead.activities.map((activity) => ({
        id: activity.id,
        type: activity.type,
        description: activity.description,
        createdAt: activity.created_at.toISOString(),
        userName: activity.user?.name ?? null,
      })),
      ...lead.leadNotes.map((note) => ({
        id: "note:" + note.id,
        type: "LEAD_NOTE_ADDED",
        description: note.content,
        createdAt: note.created_at.toISOString(),
        userName: note.user.name,
      })),
    ].sort(
      (left, right) =>
        right.createdAt.localeCompare(left.createdAt) ||
        right.id.localeCompare(left.id),
    ),
    followUpTasks: lead.followUpTasks.map((task) => ({
      id: task.id,
      title: task.title,
      description: task.description,
      dueAt: task.due_at.toISOString(),
      status: task.status,
      completedAt: task.completed_at?.toISOString() ?? null,
      assignedToName: task.user.name,
    })),
  };
}
