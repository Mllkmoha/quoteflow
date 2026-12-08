"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, LoaderCircle } from "lucide-react";
import { updateLeadStatus } from "@/app/leads/[id]/actions";

const statuses = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "PROPOSAL_SENT", label: "Proposal sent" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
] as const;

type Status = (typeof statuses)[number]["value"];

export function LeadStatusControl({
  leadId,
  currentStatus,
}: {
  leadId: string;
  currentStatus: Status;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(currentStatus);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleChange(nextStatus: Status) {
    if (nextStatus === status || isPending) return;

    setMessage("");

    startTransition(async () => {
      const result = await updateLeadStatus(leadId, nextStatus);

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      setStatus(result.status);
      setMessage(
        result.unchanged ? "Status is already up to date." : "Status updated.",
      );
      router.refresh();
    });
  }

  return (
    <div className="mt-5 space-y-3">
      <label
        htmlFor="lead-status"
        className="block text-xs font-medium text-muted-foreground"
      >
        Change lead status
      </label>

      <div className="relative max-w-xs">
        <select
          id="lead-status"
          value={status}
          disabled={isPending}
          onChange={(event) => handleChange(event.target.value as Status)}
          className="w-full appearance-none rounded-lg border border-border bg-surface px-3 py-2.5 pr-10 text-sm font-medium text-foreground outline-none transition hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-wait disabled:opacity-60"
        >
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
          {isPending ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <ChevronDown size={16} />
          )}
        </span>
      </div>

      <p
        aria-live="polite"
        className={`flex min-h-4 items-center gap-1.5 text-xs ${
          message.startsWith("Status updated")
            ? "text-success"
            : message
              ? "text-danger"
              : "text-muted-foreground"
        }`}
      >
        {message.startsWith("Status updated") && <Check size={13} />}
        {message}
      </p>
    </div>
  );
}
