"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  Mail,
  UserRound,
  Workflow,
} from "lucide-react";
import type {
  AutomationExecutionStatus,
  EmailDeliveryStatus,
  OutboxEventStatus,
} from "@prisma/client";

import { AutomationStatusBadge } from "@/components/automation/automation-status-badge";

// Adapted from Prefect's FlowRunCard presentation structure.
// Source: https://github.com/PrefectHQ/prefect/blob/main/ui-v2/src/components/flow-runs/flow-run-card/flow-run-card.tsx
// Modified for QuoteFlow Outbox events, n8n executions, and Gmail delivery records.

type LatestExecution = {
  attemptNumber: number;
  status: AutomationExecutionStatus;
};

type AutomationEventCardProps = {
  eventId: string;
  eventType: string;
  status: OutboxEventStatus;
  attempts: number;
  activityLabel: string;

  lead: {
    id: string;
    name: string;
    email: string;
    city: string;
    isDeleted: boolean;
  };

  latestExecution: LatestExecution | null;
  emailStatus: EmailDeliveryStatus | null;

  expanded: boolean;
  onToggle: () => void;
  children?: ReactNode;
};

const STATUS_ACCENT: Record<OutboxEventStatus, string> = {
  PENDING: "border-l-primary",
  DISPATCHING: "border-l-solar-accent",
  AWAITING_CALLBACK: "border-l-warning",
  SUCCEEDED: "border-l-success",
  FAILED: "border-l-danger",
};

function formatEventType(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function AutomationEventCard({
  eventId,
  eventType,
  status,
  attempts,
  activityLabel,
  lead,
  latestExecution,
  emailStatus,
  expanded,
  onToggle,
  children,
}: AutomationEventCardProps) {
  const detailsId = `automation-event-${eventId}-details`;

  return (
    <article
      className={[
        "overflow-hidden rounded-xl border border-border border-l-[5px]",
        "bg-surface shadow-sm transition duration-200",
        "hover:shadow-md",
        STATUS_ACCENT[status],
      ].join(" ")}
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary">
              <Workflow size={19} strokeWidth={1.8} aria-hidden="true" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
                  {formatEventType(eventType)}
                </h3>
                <span
                  className="rounded-md bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted"
                  title={eventId}
                >
                  {eventId.slice(0, 8)}
                </span>
              </div>

            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            <AutomationStatusBadge status={status} />
            <span className="rounded-md border border-border bg-background px-2 py-1 text-[10px] font-semibold tabular-nums text-muted">
              {attempts} {attempts === 1 ? "attempt" : "attempts"}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border/70 pt-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted">
              <UserRound size={15} aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Customer
                </span>
                {lead.isDeleted ? (
                  <span className="truncate text-xs font-semibold text-foreground">
                    {lead.name}
                  </span>
                ) : (
                  <Link
                    href={`/leads/${lead.id}`}
                    className="inline-flex items-center gap-1 truncate text-xs font-semibold text-foreground transition hover:text-primary"
                  >
                    {lead.name}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </Link>
                )}
                {lead.isDeleted && (
                  <span className="rounded bg-warning-soft px-1.5 py-0.5 text-[10px] text-warning">
                    Archived
                  </span>
                )}
              </div>
              <p className="mt-0.5 max-w-[320px] truncate text-[11px] text-muted">
                {lead.email}
                {lead.city ? ` · ${lead.city}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted">
            <CalendarClock size={14} aria-hidden="true" />
            <span className="whitespace-nowrap">{activityLabel}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted">Attempt</span>
            <span className="font-semibold tabular-nums text-foreground">
              {latestExecution ? `#${latestExecution.attemptNumber}` : "—"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Mail size={14} className="text-muted" aria-hidden="true" />
            {emailStatus ? (
              <AutomationStatusBadge status={emailStatus} />
            ) : (
              <span className="text-xs text-muted">Not tracked</span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={detailsId}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {expanded ? "Hide details" : "Inspect"}
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${
                expanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {expanded && (
        <div
          id={detailsId}
          className="border-t border-border bg-background/40 p-3 sm:p-5"
        >
          {children}
        </div>
      )}
    </article>
  );
}
