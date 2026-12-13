"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, LoaderCircle } from "lucide-react";
import { updateFollowUpTaskStatus } from "@/app/leads/[id]/actions";

const statuses = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

type TaskStatus = (typeof statuses)[number]["value"];

export function FollowUpTaskControl({
  leadId,
  taskId,
  currentStatus,
}: {
  leadId: string;
  taskId: string;
  currentStatus: TaskStatus;
}) {
  const router = useRouter();
  const router = useRouter();
  const [status, setStatus] = useState<TaskStatus>(currentStatus);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleChange(nextStatus: TaskStatus) {
    if (nextStatus === status || isPending) return;

    setMessage("");

    startTransition(async () => {
      const result = await updateFollowUpTaskStatus(
        leadId,
        taskId,
        nextStatus,
      );

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      setStatus(result.status);
      setMessage(
        result.unchanged ? "Task is already up to date." : "Task updated.",
      );
      router.refresh();
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-col items-start gap-2 sm:items-end">
      <div className="relative w-full">
        <select
          aria-label="Update follow-up task status"
          value={status}
          disabled={isPending}
          onChange={(event) => handleChange(event.target.value as TaskStatus)}
          className="w-full appearance-none rounded-lg border border-border bg-surface py-2 pl-3 pr-9 text-xs font-medium text-foreground outline-none transition hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-wait disabled:opacity-60"
        >
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
          {isPending ? (
            <LoaderCircle size={14} className="animate-spin" />
          ) : (
            <ChevronDown size={14} />
          )}
        </span>
      </div>

      <p
        aria-live="polite"
        className={
          "flex min-h-4 items-center gap-1 text-[11px] " +
          (message.startsWith("Task updated")
            ? "text-success"
            : message
              ? "text-danger"
              : "text-muted-foreground")
        }
      >
        {message.startsWith("Task updated") && <Check size={12} />}
        {message}
      </p>
    </div>
  );
}
