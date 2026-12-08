"use server";

import { revalidatePath } from "next/cache";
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

type LeadStatus = (typeof LEAD_STATUSES)[number];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const statusLabels: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal sent",
  WON: "Won",
  LOST: "Lost",
};

export type UpdateLeadStatusResult =
  | { success: true; status: LeadStatus; unchanged?: true }
  | { success: false; message: string };

export async function updateLeadStatus(
  leadId: string,
  nextStatus: string,
): Promise<UpdateLeadStatusResult> {
  if (!UUID_PATTERN.test(leadId)) {
    return { success: false, message: "Invalid lead reference." };
  }

  if (!LEAD_STATUSES.some((status) => status === nextStatus)) {
    return { success: false, message: "Select a valid lead status." };
  }

  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return {
      success: false,
      message: "Your session has expired. Sign in again.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!user) {
    return { success: false, message: "Your account could not be verified." };
  }

  const status = nextStatus as LeadStatus;

  const result = await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.findFirst({
      where: { id: leadId, deleted_at: null },
      select: { status: true },
    });

    if (!lead) {
      return {
        success: false as const,
        message: "This lead no longer exists.",
      };
    }

    if (lead.status === status) {
      return { success: true as const, status, unchanged: true as const };
    }

    const updated = await tx.lead.updateMany({
      where: { id: leadId, status: lead.status, deleted_at: null },
      data: { status },
    });

    if (updated.count !== 1) {
      return {
        success: false as const,
        message: "This lead was updated elsewhere. Refresh and try again.",
      };
    }

    await tx.activity.create({
      data: {
        leadId,
        userId: user.id,
        type: "LEAD_STATUS_CHANGED",
        description: `Status changed from ${statusLabels[lead.status]} to ${statusLabels[status]}.`,
        metadata: {
          previousStatus: lead.status,
          newStatus: status,
        },
      },
    });

    return { success: true as const, status };
  });

  if (result.success) {
    revalidatePath(`/leads/${leadId}`);
    revalidatePath("/leads");
  }

  return result;
}

const TASK_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

type TaskStatus = (typeof TASK_STATUSES)[number];

type UpdateFollowUpTaskStatusResult =
  | { success: true; status: TaskStatus; unchanged?: true }
  | { success: false; message: string };

const taskStatusLabels: Record<TaskStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export async function updateFollowUpTaskStatus(
  leadId: string,
  taskId: string,
  nextStatus: string,
): Promise<UpdateFollowUpTaskStatusResult> {
  if (!UUID_PATTERN.test(leadId) || !UUID_PATTERN.test(taskId)) {
    return { success: false, message: "Invalid task reference." };
  }

  if (!TASK_STATUSES.some((status) => status === nextStatus)) {
    return { success: false, message: "Select a valid task status." };
  }

  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return {
      success: false,
      message: "Your session has expired. Sign in again.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!user) {
    return { success: false, message: "Your account could not be verified." };
  }

  const status = nextStatus as TaskStatus;

  const result = await prisma.$transaction(async (tx) => {
    const task = await tx.followUpTask.findFirst({
      where: { id: taskId, leadId },
      select: { status: true, title: true },
    });

    if (!task) {
      return {
        success: false as const,
        message: "This follow-up task no longer exists.",
      };
    }

    if (task.status === status) {
      return { success: true as const, status, unchanged: true as const };
    }

    const updated = await tx.followUpTask.updateMany({
      where: { id: taskId, leadId, status: task.status },
      data: {
        status,
        completed_at: status === "COMPLETED" ? new Date() : null,
      },
    });

    if (updated.count !== 1) {
      return {
        success: false as const,
        message: "This task was updated elsewhere. Refresh and try again.",
      };
    }

    await tx.activity.create({
      data: {
        leadId,
        userId: user.id,
        type: "FOLLOW_UP_TASK_STATUS_CHANGED",
        description: `Task "${task.title}" changed from ${taskStatusLabels[task.status]} to ${taskStatusLabels[status]}.`,
        metadata: {
          taskId,
          taskTitle: task.title,
          previousStatus: task.status,
          newStatus: status,
        },
      },
    });

    return { success: true as const, status };
  });

  if (result.success) {
    revalidatePath(`/leads/${leadId}`);
    revalidatePath("/leads");
    revalidatePath("/follow-ups");
  }

  return result;
}
