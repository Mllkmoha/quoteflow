"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, Search } from "lucide-react";
import { FollowUpTaskControl } from "@/components/leads/follow-up-task-control";

type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

type FollowUp = {
  id: string;
  leadId: string;
  title: string;
  description: string;
  dueAt: string;
  status: TaskStatus;
  completedAt: string | null;
  assignedToName: string;
  lead: {
    name: string;
    city: string;
    status: string;
  };
};

let clockSnapshot = 0;

function subscribeToClock(onStoreChange: () => void) {
  clockSnapshot = Date.now();
  onStoreChange();

  const interval = window.setInterval(() => {
    clockSnapshot = Date.now();
    onStoreChange();
  }, 30_000);

  return () => window.clearInterval(interval);
}

function getClientTime() {
  return clockSnapshot;
}

function getServerTime() {
  return 0;
}

type StatusFilter =
  | "All"
  | "Overdue"
  | "Due today"
  | "Upcoming"
  | "Completed"
  | "Cancelled";

function berlinDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function getScheduleStatus(task: FollowUp, now: Date) {
  if (task.status === "COMPLETED") return "Completed";
  if (task.status === "CANCELLED") return "Cancelled";

  const dueAt = new Date(task.dueAt);

  if (dueAt.getTime() < now.getTime()) return "Overdue";
  if (berlinDate(dueAt) === berlinDate(now)) return "Due today";

  return "Upcoming";
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Berlin",
});

export function FollowUpsClient({ initialTasks }: { initialTasks: FollowUp[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("All");
  const timestamp = useSyncExternalStore(
    subscribeToClock,
    getClientTime,
    getServerTime,
  );
  const now = timestamp === 0 ? null : new Date(timestamp);

  const tasks = initialTasks.map((task) => ({
    task,
    scheduleStatus: now ? getScheduleStatus(task, now) : "Upcoming",
  }));

  const query = search.trim().toLowerCase();

  const filteredTasks = tasks.filter(({ task, scheduleStatus }) => {
    const matchesSearch =
      !query ||
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.lead.name.toLowerCase().includes(query) ||
      task.lead.city.toLowerCase().includes(query) ||
      task.assignedToName.toLowerCase().includes(query) ||
      task.leadId.toLowerCase().includes(query);

    return (
      matchesSearch &&
      (status === "All" || scheduleStatus === status)
    );
  });

  const overdue = now
    ? tasks.filter(({ task }) => getScheduleStatus(task, now) === "Overdue").length
    : 0;

  const dueToday = now
    ? tasks.filter(({ task }) => getScheduleStatus(task, now) === "Due today").length
    : 0;

  const openTasks = initialTasks.filter(
    (task) => task.status === "PENDING" || task.status === "IN_PROGRESS",
  ).length;

  const summary = [
    {
      label: "Open tasks",
      value: openTasks,
      detail: "Awaiting completion",
    },
    {
      label: "Overdue",
      value: overdue,
      detail: "Require attention",
    },
    {
      label: "Due today",
      value: dueToday,
      detail: "Scheduled for today",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header>
        <p className="text-xs font-semibold tracking-[0.14em] text-primary">
          OPERATIONS
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          Follow-ups
        </h1>
        <p className="mt-1 text-sm text-muted">
          Keep customer conversations moving with timely actions.
        </p>
      </header>

      <section
        className="grid gap-3 sm:grid-cols-3"
        aria-label="Task summary"
      >
        {summary.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <p className="text-sm text-muted">{item.label}</p>
            <p className="mt-3 text-2xl font-semibold tabular-nums text-foreground">
              {String(item.value).padStart(2, "0")}
            </p>
            <p className="mt-1 text-xs text-muted">{item.detail}</p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Task queue</h2>
            <p className="mt-1 text-xs text-muted">
              {filteredTasks.length} matching tasks
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative sm:w-60">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tasks or leads"
                aria-label="Search tasks or leads"
                className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as StatusFilter)
              }
              aria-label="Filter by status"
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
            >
              <option value="All">All statuses</option>
              <option value="Overdue">Overdue</option>
              <option value="Due today">Due today</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {filteredTasks.length > 0 ? (
          <div className="divide-y divide-border">
            {filteredTasks.map(({ task, scheduleStatus }) => (
              <article
                key={task.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {task.title}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        scheduleStatus === "Overdue"
                          ? "bg-danger-soft text-danger"
                          : scheduleStatus === "Due today"
                            ? "bg-solar-accent-soft text-solar-accent-foreground"
                            : scheduleStatus === "Completed"
                              ? "bg-success-soft text-success"
                              : scheduleStatus === "Cancelled"
                                ? "bg-warning-soft text-warning"
                                : "bg-primary-soft text-primary"
                      }`}
                    >
                      {scheduleStatus}
                    </span>
                  </div>

                  {task.description && (
                    <p className="mt-1.5 text-sm text-muted">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock size={14} />
                      {dateFormatter.format(new Date(task.dueAt))}
                    </span>
                    <span>{task.assignedToName}</span>
                    <span>{task.lead.city}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-border pt-3 sm:w-52 sm:shrink-0 sm:items-end sm:border-0 sm:pt-0">
                  <div className="flex w-full items-center justify-between gap-3 sm:justify-end">
                    <div className="min-w-0 sm:text-right">
                      <p className="truncate text-sm font-medium text-foreground">
                        {task.lead.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {task.lead.status.replaceAll("_", " ")}
                      </p>
                    </div>
                    <Link
                      href={`/leads/${task.leadId}`}
                      aria-label={`View ${task.lead.name} details`}
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>

                  <FollowUpTaskControl
                    leadId={task.leadId}
                    taskId={task.id}
                    currentStatus={task.status}
                  />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <h3 className="text-sm font-semibold text-foreground">
              {initialTasks.length === 0
                ? "No follow-up tasks yet"
                : "No matching tasks"}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {initialTasks.length === 0
                ? "Tasks assigned to your team will appear here."
                : "Try changing your search or filters."}
            </p>
            {(search || status !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("All");
                }}
                className="mt-3 text-sm font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
