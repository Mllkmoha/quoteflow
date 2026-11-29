"use client";

import { useSyncExternalStore } from "react";
import { Check, RotateCcw } from "lucide-react";
import {
  demoFollowUps,
  getFollowUpStatus,
} from "@/lib/demo-follow-ups";
import {
  getCompletedFollowUps,
  getServerCompletedFollowUps,
  setFollowUpCompleted,
  subscribeToFollowUps,
} from "@/lib/follow-up-store";

type FollowUpTasksProps = {
  leadId: string;
  now: string;
};

export function FollowUpTasks({ leadId, now }: FollowUpTasksProps) {
  const completedIds = useSyncExternalStore(
    subscribeToFollowUps,
    getCompletedFollowUps,
    getServerCompletedFollowUps
  );

  const tasks = demoFollowUps.filter((task) => task.leadId === leadId);
  const openCount = tasks.filter(
    (task) => !completedIds.includes(task.id)
  ).length;

  return (
    <section className="rounded-xl border border-[#E5E8E2] bg-white p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#172B2A]">
            Follow-up tasks
          </h2>
          <p className="mt-1 text-sm text-[#697386]">
            Scheduled actions for this opportunity
          </p>
        </div>
        <span className="text-sm text-[#697386]">
          {openCount} open tasks
        </span>
      </div>

      <div className="divide-y divide-[#E5E8E2]">
        {tasks.map((task) => {
          const completed = completedIds.includes(task.id);
          const taskStatus = completed
            ? "Completed"
            : getFollowUpStatus(task.dueAt, new Date(now));

          return (
            <div
              key={task.id}
              className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <h3 className={`text-sm font-medium ${
                  completed
                    ? "text-[#697386] line-through"
                    : "text-[#172B2A]"
                }`}>
                  {task.title}
                </h3>
                <p className="mt-1 text-sm leading-6 text-[#697386]">
                  {task.description}
                </p>
                <p className="mt-2 text-xs text-[#697386]">
                  Due: {new Intl.DateTimeFormat("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Berlin",
                  }).format(new Date(task.dueAt))}
                  <span className="mx-1">·</span>
                  Demo account
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  completed
                    ? "bg-surface-muted text-muted"
                    : taskStatus === "Overdue"
                      ? "bg-[#FCEBEC] text-[#B42332]"
                      : taskStatus === "Due today"
                        ? "bg-[#FBF3E5] text-[#8A5A12]"
                        : "bg-[#E8F2F0] text-[#155E63]"
                }`}>
                  {taskStatus}
                </span>

                <span className="rounded-full bg-[#F0F2EF] px-2.5 py-1 text-xs font-medium text-[#48534F]">
                  {task.priority} priority
                </span>

                <button
                  type="button"
                  onClick={() => setFollowUpCompleted(task.id, !completed)}
                  aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {completed ? <RotateCcw size={14} /> : <Check size={14} />}
                  {completed ? "Reopen" : "Complete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-5 border-t border-[#E5E8E2] pt-4 text-xs text-[#697386]">
        Demo tasks only. Completion is saved locally in this browser.
      </p>
    </section>
  );
}
