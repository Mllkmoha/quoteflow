"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, Check, RotateCcw, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { demoFollowUps, getFollowUpStatus } from "@/lib/demo-follow-ups";
import { demoLeads } from "@/lib/demo-leads";
import {
  getCompletedFollowUps,
  getServerCompletedFollowUps,
  setFollowUpCompleted,
  subscribeToFollowUps,
} from "@/lib/follow-up-store";

type StatusFilter = "All" | "Overdue" | "Due today" | "Upcoming" | "Completed";

let clockSnapshot = 0;

function subscribeToClock(onStoreChange: () => void) {
  clockSnapshot = Date.now();
  onStoreChange();

  const interval = setInterval(() => {
    clockSnapshot = Date.now();
    onStoreChange();
  }, 30_000);

  return () => clearInterval(interval);
}

function getClientTime() {
  return clockSnapshot;
}

function getServerTime() {
  return 0;
}

export default function FollowUpsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("All");
  const [priority, setPriority] = useState("All");
  const completedIds = useSyncExternalStore(
    subscribeToFollowUps,
    getCompletedFollowUps,
    getServerCompletedFollowUps
  );
  const timestamp = useSyncExternalStore(
    subscribeToClock,
    getClientTime,
    getServerTime
  );
  const now = timestamp === 0 ? null : new Date(timestamp);

  const tasks = demoFollowUps
    .map((task) => ({
      task,
      status: completedIds.includes(task.id)
        ? "Completed"
        : now
          ? getFollowUpStatus(task.dueAt, now)
          : "Upcoming",
      lead: demoLeads.find((lead) => lead.id === task.leadId),
    }))
    .filter(({ task, lead, status: taskStatus }) => {
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        (lead?.name.toLowerCase().includes(query) ?? false) ||
        task.leadId.toLowerCase().includes(query);

      return (
        matchesSearch &&
        (status === "All" || taskStatus === status) &&
        (priority === "All" || task.priority === priority)
      );
    });

  const overdue = now
    ? demoFollowUps.filter((task) => !completedIds.includes(task.id) && getFollowUpStatus(task.dueAt, now) === "Overdue").length
    : 0;
  const dueToday = now
    ? demoFollowUps.filter((task) => !completedIds.includes(task.id) && getFollowUpStatus(task.dueAt, now) === "Due today").length
    : 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-7">
        <header>
          <p className="text-xs font-semibold tracking-[0.14em] text-primary">OPERATIONS</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Follow-ups</h1>
          <p className="mt-1 text-sm text-muted">
            Keep customer conversations moving with timely actions.
          </p>
        </header>

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Task summary">
          {[
            { label: "Open tasks", value: demoFollowUps.length - completedIds.length, detail: "Across all demo leads" },
            { label: "Overdue", value: overdue, detail: "Require attention" },
            { label: "Due today", value: dueToday, detail: "Scheduled for today" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border bg-surface p-4">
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
              <p className="mt-1 text-xs text-muted">{tasks.length} matching tasks</p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative sm:w-60">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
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
                onChange={(event) => setStatus(event.target.value as StatusFilter)}
                aria-label="Filter by status"
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              >
                <option value="All">All statuses</option>
                <option value="Overdue">Overdue</option>
                <option value="Due today">Due today</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Completed">Completed</option>
              </select>

              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                aria-label="Filter by priority"
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              >
                <option value="All">All priorities</option>
                <option value="High">High priority</option>
                <option value="Normal">Normal priority</option>
                <option value="Low">Low priority</option>
              </select>
            </div>
          </div>

          {tasks.length > 0 ? (
            <div className="divide-y divide-border">
              {tasks.map(({ task, lead, status: taskStatus }) => (
                <article key={task.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">{task.title}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        taskStatus === "Overdue"
                          ? "bg-[#FCEBEC] text-[#B42332]"
                          : taskStatus === "Due today"
                            ? "bg-[#FBF3E5] text-[#8A5A12]"
                            : "bg-[#E8F2F0] text-[#155E63]"
                      }`}>
                        {taskStatus}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-muted">{task.description}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock size={14} />
                        {new Intl.DateTimeFormat("en-GB", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Europe/Berlin",
                        }).format(new Date(task.dueAt))}
                      </span>
                      <span>{task.priority} priority</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 sm:border-0 sm:pt-0">
                    <div>
                      <p className="text-sm font-medium text-foreground">{lead?.name ?? "Unknown lead"}</p>
                      <p className="mt-0.5 text-xs text-muted">{task.leadId}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFollowUpCompleted(task.id, taskStatus !== "Completed")}
                      aria-label={taskStatus === "Completed" ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {taskStatus === "Completed" ? <RotateCcw size={14} /> : <Check size={14} />}
                      {taskStatus === "Completed" ? "Reopen" : "Complete"}
                    </button>
                    <Link
                      href={`/leads/${task.leadId}`}
                      aria-label={`View ${lead?.name ?? "lead"} details`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <h3 className="text-sm font-semibold text-foreground">No matching tasks</h3>
              <p className="mt-1 text-sm text-muted">Try changing your search or filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("All");
                  setPriority("All");
                }}
                className="mt-3 text-sm font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        <p className="text-xs leading-5 text-muted">
          Demo data only. Task creation, assignment and completion will be connected with the backend later.
        </p>
      </div>
    </AppShell>
  );
}
