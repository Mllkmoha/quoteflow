import "server-only";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

async function requireAuthenticatedUser() {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!user) redirect("/login");

  return user;
}

export async function getFollowUpsPage() {
  await requireAuthenticatedUser();

  const tasks = await prisma.followUpTask.findMany({
    where: {
      lead: {
        deleted_at: null,
      },
    },
    select: {
      id: true,
      leadId: true,
      title: true,
      description: true,
      due_at: true,
      status: true,
      completed_at: true,
      user: {
        select: {
          name: true,
        },
      },
      lead: {
        select: {
          name: true,
          city: true,
          status: true,
        },
      },
    },
    orderBy: [{ due_at: "asc" }, { id: "asc" }],
  });

  const items = tasks.map((task) => ({
    id: task.id,
    leadId: task.leadId,
    title: task.title,
    description: task.description ?? "",
    dueAt: task.due_at.toISOString(),
    status: task.status,
    completedAt: task.completed_at?.toISOString() ?? null,
    assignedToName: task.user.name,
    lead: {
      name: task.lead.name,
      city: task.lead.city,
      status: task.lead.status,
    },
  }));

  return {
    tasks: items,
    summary: {
      total: items.length,
      open: items.filter(
        (task) => task.status === "PENDING" || task.status === "IN_PROGRESS",
      ).length,
      completed: items.filter((task) => task.status === "COMPLETED").length,
      cancelled: items.filter((task) => task.status === "CANCELLED").length,
    },
  };
}
