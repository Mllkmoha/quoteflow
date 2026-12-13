"use client";

import { CalendarClock, CheckCircle2, Clock3, ListTodo } from "lucide-react";
import { FollowUpTaskControl } from "@/components/leads/follow-up-task-control";

type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

type FollowUpTask = {
  id: string;
  title: string;
  description: string | null;
  dueAt: string;
  status: TaskStatus;
  assignedToName: string;
};

type ScheduleStatus =
  | "Overdue"
  | "Due today"
  | "Upcoming"
  | "Completed"
  | "Cancelled";

const berlinDateKey = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/Berlin",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Berlin",
});

const scheduleStatusStyles: Record<ScheduleStatus, string> = {
  Overdue: "bg-danger-soft text-danger",
  "Due today": "bg-warning-soft text-warning",
  Upcoming: "bg-primary-soft text-primary",
  Completed: "bg-success-soft text-success",
  Cancelled: "bg-surface-muted text-muted",
};

function getScheduleStatus(
  task: FollowUpTask,
  now: Date,
): ScheduleStatus {
  if (task.status === "COMPLETED") return "Completed";
  if (task.status === "CANCELLED") return "Cancelled";

  const dueAt = new Date(task.dueAt);

  if (dueAt.getTime() < now.getTime()) {
    return "Overdue";
  }

  if (berlinDateKey.format(dueAt) === berlinDateKey.format(now)) {
    return "Due today";
  }

  return "Upcoming";
}

function sortTasks(tasks: FollowUpTask[]): FollowUpTask[] {
  return [...tasks].sort((left, right) => {
    const leftIsClosed =
      left.status === "COMPLETED" || left.status === "CANCELLED";
    const rightIsClosed =
      right.status === "COMPLETED" || right.status === "CANCELLED";

    if (leftIsClosed !== rightIsClosed) {
      return leftIsClosed ? 1 : -1;
    }

    return new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime();
  });
}

export function FollowUpTasks({
  leadId,
  tasks,
  now,
}: {
  leadId: string;
  tasks: FollowUpTask[];
  now: string;
}) {
  const currentTime = new Date(now);
  const orderedTasks = sortTasks(tasks);
  const openCount = tasks.filter(
    (task) => task.status === "PENDING" || task.status === "IN_PROGRESS",
  ).length;

  return (
    <section
      aria-labelledby="follow-ups-heading"
      className="overflow-hidden rounded-xl border border-border bg-surface"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <ListTodo size={16} className="text-muted" />
          <div>
            <h2 id="follow-ups-heading" className="text-sm font-semibold text-foreground">
              Follow-up tasks
            </h2>
            <p className="mt-1 text-xs text-muted">
              Tasks recorded for this customer.
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-xs font-medium tabular-nums text-muted">
          {openCount} open
        </span>
      </div>

      {orderedTasks.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-muted text-muted">
            <CalendarClock size={18} />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            No follow-up tasks yet
          </p>
          <p className="mt-1 text-xs text-muted">
            Tasks assigned to this customer will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {orderedTasks.map((task) => {
            const scheduleStatus = getScheduleStatus(task, currentTime);

            return (
              <li key={task.id} className="space-y-3 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-xs font-semibold text-foreground">
                      {task.title}
                    </h3>
                    {task.description && (
                      <p className="mt-1 break-words text-xs leading-5 text-muted">
                        {task.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={
                      "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-semibold " +
                      scheduleStatusStyles[scheduleStatus]
                    }
                  >
                    {scheduleStatus}
                  </span>
                </div>

                <div className="flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={12} />
                      {dateTimeFormatter.format(new Date(task.dueAt))}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 size={12} />
                      {task.assignedToName}
                    </span>
                  </div>

                  <div className="sm:w-40">
                    <FollowUpTaskControl
                      leadId={leadId}
                      taskId={task.id}
                      currentStatus={task.status}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
