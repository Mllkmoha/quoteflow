import Link from "next/link";
import { type ReactNode } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
} from "lucide-react";

import { FollowUpTaskControl } from "@/components/leads/follow-up-task-control";

type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

type FollowUpTask = {
  id: string;
  title: string;
  description: string;
  dueAt: string;
  status: TaskStatus;
  completedAt: string | null;
  assignedToName: string;
};

type FollowUpTasksProps = {
  leadId: string;
  tasks: FollowUpTask[];
};

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Berlin",
});

const STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

function isOpen(status: TaskStatus) {
  return status === "PENDING" || status === "IN_PROGRESS";
}

export function FollowUpTasks({ leadId, tasks }: FollowUpTasksProps) {
  const now = Date.now();
  const openCount = tasks.filter((task) => isOpen(task.status)).length;
  const overdueCount = tasks.filter(
    (task) =>
      isOpen(task.status) && new Date(task.dueAt).getTime() < now,
  ).length;
  const completedCount = tasks.filter(
    (task) => task.status === "COMPLETED",
  ).length;

  return (
    <section
      aria-labelledby="lead-follow-ups-heading"
      className="overflow-hidden rounded-xl border border-border bg-surface"
    >
      <div className="flex flex-col gap-4 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="lead-follow-ups-heading"
            className="text-sm font-semibold text-foreground"
          >
            Follow-up tasks
          </h2>
          <p className="mt-1 text-xs text-muted">
            Scheduled work linked to this customer.
          </p>
        </div>

        <Link
          href="/follow-ups"
          className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-md px-2 text-xs font-medium text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          View task queue
          <CalendarClock size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
        <SummaryItem
          icon={<ClipboardList size={14} />}
          label="Open"
          value={openCount}
        />
        <SummaryItem
          icon={<AlertCircle size={14} />}
          label="Overdue"
          value={overdueCount}
        />
        <SummaryItem
          icon={<CheckCircle2 size={14} />}
          label="Completed"
          value={completedCount}
        />
      </div>

      {tasks.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-background text-muted">
            <CalendarClock size={18} aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            No follow-up tasks yet
          </p>
          <p className="mt-1 text-xs text-muted">
            Tasks created for this lead will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {tasks.map((task) => {
            const dueDate = new Date(task.dueAt);
            const overdue = isOpen(task.status) && dueDate.getTime() < now;

            return (
              <li
                key={task.id}
                className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-words text-xs font-semibold text-foreground">
                      {task.title}
                    </h3>
                    {overdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-semibold text-danger">
                        <AlertCircle size={11} aria-hidden="true" />
                        Overdue
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="mt-1.5 max-w-2xl break-words text-xs leading-5 text-muted">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={12} aria-hidden="true" />
                      <time dateTime={task.dueAt}>
                        Due {DATE_TIME_FORMATTER.format(dueDate)}
                      </time>
                    </span>
                    <span>Assigned to {task.assignedToName}</span>
                    <span>{STATUS_LABELS[task.status]}</span>
                  </div>
                </div>

                <div className="w-full shrink-0 lg:w-40">
                  <FollowUpTaskControl
                    leadId={leadId}
                    taskId={task.id}
                    currentStatus={task.status}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function SummaryItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-3 py-3 sm:flex-row sm:items-center sm:justify-center sm:gap-2">
      <span className="text-muted" aria-hidden="true">
        {icon}
      </span>
      <span className="text-[11px] text-muted">{label}</span>
      <span className="text-sm font-semibold tabular-nums text-foreground">
        {value}
      </span>
    </div>
  );
}
