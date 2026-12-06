import "server-only";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const OPEN_TASK_STATUSES = ["PENDING", "IN_PROGRESS"] as const;

export async function getDashboardData() {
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

  const now = new Date();
  const thirtyDaysAgo = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000,
  );

  const activeLeadFilter = {
    deleted_at: null,
  };

  const openTaskFilter = {
    status: {
      in: [...OPEN_TASK_STATUSES],
    },
    lead: {
      deleted_at: null,
    },
  };

  const [
    leadStatusGroups,
    newLeadsCount,
    recentLeads,
    openFollowUpsCount,
    overdueFollowUpsCount,
    upcomingFollowUps,
  ] = await Promise.all([
    prisma.lead.groupBy({
      by: ["status"],
      where: activeLeadFilter,
      _count: {
        _all: true,
      },
    }),

    prisma.lead.count({
      where: {
        ...activeLeadFilter,
        created_at: {
          gte: thirtyDaysAgo,
        },
      },
    }),

    prisma.lead.findMany({
      where: activeLeadFilter,
      orderBy: [
        { created_at: "desc" },
        { id: "desc" },
      ],
      take: 5,
      select: {
        id: true,
        name: true,
        email: true,
        city: true,
        annual_electricity_consumption_kwh: true,
        status: true,
        created_at: true,
      },
    }),

    prisma.followUpTask.count({
      where: openTaskFilter,
    }),

    prisma.followUpTask.count({
      where: {
        ...openTaskFilter,
        due_at: {
          lt: now,
        },
      },
    }),

    prisma.followUpTask.findMany({
      where: openTaskFilter,
      orderBy: [
        { due_at: "asc" },
        { id: "asc" },
      ],
      take: 5,
      select: {
        id: true,
        title: true,
        due_at: true,
        status: true,
        lead: {
          select: {
            id: true,
            name: true,
            city: true,
          },
        },
      },
    }),
  ]);

  const leadCounts = {
    NEW: 0,
    CONTACTED: 0,
    QUALIFIED: 0,
    PROPOSAL_SENT: 0,
    WON: 0,
    LOST: 0,
  };

  for (const group of leadStatusGroups) {
    leadCounts[group.status] = group._count._all;
  }

  return {
    metrics: {
      newLeads: newLeadsCount,
      qualifiedLeads: leadCounts.QUALIFIED,
      openFollowUps: openFollowUpsCount,
      overdueFollowUps: overdueFollowUpsCount,
    },
    leadCounts,
    recentLeads: recentLeads.map((lead) => ({
      ...lead,
      created_at: lead.created_at.toISOString(),
    })),
    upcomingFollowUps: upcomingFollowUps.map((task) => ({
      ...task,
      due_at: task.due_at.toISOString(),
    })),
  };
}
