"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Mail,
  RefreshCw,
  Search,
  Workflow,
  X,
} from "lucide-react";

import { AutomationEventCard } from "@/components/automation/automation-event-card";
import { AutomationStatusBadge } from "@/components/automation/automation-status-badge";
import type { getAutomationPage } from "@/lib/automation/queries";

type AutomationPageData = Awaited<ReturnType<typeof getAutomationPage>>;

type StatusFilter =
  | "All"
  | "PENDING"
  | "DISPATCHING"
  | "AWAITING_CALLBACK"
  | "SUCCEEDED"
  | "FAILED";

const STATUS_TABS: Array<{
  value: StatusFilter;
  label: string;
  count: (data: AutomationPageData) => number;
}> = [
  {
    value: "All",
    label: "All events",
    count: (data) => data.summary.totalEvents,
  },
  {
    value: "PENDING",
    label: "Pending",
    count: (data) => data.summary.events.PENDING,
  },
  {
    value: "DISPATCHING",
    label: "Dispatching",
    count: (data) => data.summary.events.DISPATCHING,
  },
  {
    value: "AWAITING_CALLBACK",
    label: "Awaiting callback",
    count: (data) => data.summary.events.AWAITING_CALLBACK,
  },
  {
    value: "SUCCEEDED",
    label: "Succeeded",
    count: (data) => data.summary.events.SUCCEEDED,
  },
  {
    value: "FAILED",
    label: "Failed",
    count: (data) => data.summary.events.FAILED,
  },
];

function formatEventType(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(
  value: string | null,
  formatter: Intl.DateTimeFormat,
) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return formatter.format(date);
}

function formatDuration(startedAt: string, finishedAt: string | null) {
  if (!finishedAt) return "Still running";

  const started = new Date(startedAt).getTime();
  const finished = new Date(finishedAt).getTime();

  if (!Number.isFinite(started) || !Number.isFinite(finished)) {
    return "—";
  }

  const duration = Math.max(0, finished - started);

  if (duration < 1_000) return `${duration} ms`;
  if (duration < 60_000) return `${(duration / 1_000).toFixed(1)} s`;

  const minutes = Math.floor(duration / 60_000);
  const seconds = Math.floor((duration % 60_000) / 1_000);

  return `${minutes}m ${seconds}s`;
}

function hasUncertainOutcome(errorMessage: string | null) {
  if (!errorMessage) return false;

  const normalized = errorMessage.toUpperCase();

  return (
    [
      "CALLBACK_TIMEOUT",
      "DISPATCH_LEASE_EXPIRED",
      "N8N_WEBHOOK_TIMEOUT",
      "N8N_NETWORK_ERROR",
    ].some((code) => normalized.includes(code)) ||
    /N8N_HTTP_(408|425|429|5\d{2})/.test(normalized)
  );
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone,
  onClick,
  selected = false,
}: {
  label: string;
  value: number;
  description: string;
  icon: typeof Workflow;
  tone: string;
  onClick?: () => void;
  selected?: boolean;
}) {
  const content = (
    <>
      <span className="block min-w-0">
        <span className="block text-xs font-medium text-muted">
          {label}
        </span>
        <span className="mt-1 block text-2xl font-semibold tracking-tight tabular-nums text-foreground">
          {value.toLocaleString()}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-muted">
          {description}
        </span>
      </span>
      <span
        className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${tone}`}
      >
        <Icon size={17} aria-hidden="true" />
      </span>
    </>
  );

  const className = `flex min-w-0 items-center justify-between gap-3 bg-surface px-4 py-3.5 ${
    onClick
      ? "w-full text-left transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      : ""
  } ${
    selected ? "bg-primary-soft ring-2 ring-inset ring-primary" : ""
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Filter events by email status: ${label}`}
        aria-pressed={selected}
        className={className}
      >
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}

function EventDetails({
  event,
  dateFormatter,
}: {
  event: AutomationPageData["events"][number];
  dateFormatter: Intl.DateTimeFormat;
}) {
  const latestExecution = event.executions[0];
  const uncertainExecutions = event.executions.filter((execution) =>
    hasUncertainOutcome(execution.errorMessage),
  );

  return (
    <div className="grid gap-5 rounded-xl border border-border bg-background/70 p-4 lg:grid-cols-2">
      <section className="min-w-0" aria-label="Execution attempts">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-foreground">
            Execution history
          </h4>
          <span className="text-xs tabular-nums text-muted">
            {event.executions.length}{" "}
            {event.executions.length === 1 ? "attempt" : "attempts"}
          </span>
        </div>

        {event.executions.length > 0 ? (
          <ol className="space-y-3">
            {event.executions.map((execution) => {
              const uncertain = hasUncertainOutcome(execution.errorMessage);

              return (
                <li
                  key={execution.id}
                  className="relative rounded-lg border border-border bg-surface p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Attempt {execution.attemptNumber}
                    </span>
                    <AutomationStatusBadge status={execution.status} />
                  </div>

                  <dl className="mt-3 grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-muted">Started</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatDate(execution.startedAt, dateFormatter)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Finished</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatDate(execution.finishedAt, dateFormatter)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Dispatched</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatDate(execution.dispatchedAt, dateFormatter)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Duration</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatDuration(
                          execution.startedAt,
                          execution.finishedAt,
                        )}
                      </dd>
                    </div>
                    {execution.callbackDeadlineAt && (
                      <div className="sm:col-span-2">
                        <dt className="text-muted">Callback deadline</dt>
                        <dd className="mt-0.5 font-medium text-foreground">
                          {formatDate(
                            execution.callbackDeadlineAt,
                            dateFormatter,
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {execution.errorMessage && (
                    <div className="mt-3 rounded-lg border border-danger/20 bg-danger-soft/50 p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-danger">
                        <AlertCircle size={14} aria-hidden="true" />
                        Execution error
                      </div>
                      <p className="mt-1 break-words whitespace-pre-wrap text-xs leading-5 text-foreground">
                        {execution.errorMessage}
                      </p>
                    </div>
                  )}

                  {uncertain && (
                    <div className="mt-3 rounded-lg border border-warning/30 bg-warning-soft/60 p-3">
                      <p className="text-xs font-semibold text-warning">
                        Email outcome may be unknown
                      </p>
                      <p className="mt-1 text-xs leading-5 text-foreground">
                        The automation did not confirm its result. Gmail may
                        still have sent the message. Check the Gmail thread
                        before attempting another send.
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted">
            No execution attempts have been recorded for this event.
          </p>
        )}
      </section>

      <div className="space-y-5">
        <section className="min-w-0" aria-label="Email delivery">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-foreground">
              Email delivery
            </h4>
            <Mail size={16} className="text-muted" aria-hidden="true" />
          </div>

          {event.emailDeliveries.length > 0 ? (
            <div className="space-y-3">
              {event.emailDeliveries.map((delivery) => (
                <div
                  key={delivery.id}
                  className="rounded-lg border border-border bg-surface p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {formatEventType(delivery.emailType)}
                    </span>
                    <AutomationStatusBadge status={delivery.status} />
                  </div>

                  <dl className="mt-3 space-y-2 text-xs">
                    <div>
                      <dt className="text-muted">Sent at</dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatDate(delivery.sentAt, dateFormatter)}
                      </dd>
                    </div>

                    {delivery.providerMessageId && (
                      <div>
                        <dt className="text-muted">Provider message ID</dt>
                        <dd className="mt-0.5 break-all font-mono text-[11px] text-foreground">
                          {delivery.providerMessageId}
                        </dd>
                      </div>
                    )}

                    {delivery.errorCode && (
                      <div>
                        <dt className="text-muted">Error code</dt>
                        <dd className="mt-0.5 break-words font-medium text-danger">
                          {delivery.errorCode}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted">
              No email delivery record is linked to this event.
            </p>
          )}
        </section>

        <section aria-label="Event metadata">
          <h4 className="mb-3 text-sm font-semibold text-foreground">
            Event metadata
          </h4>
          <dl className="space-y-2 rounded-lg border border-border bg-surface p-3 text-xs">
            <div>
              <dt className="text-muted">Event ID</dt>
              <dd className="mt-0.5 break-all font-mono text-[11px] text-foreground">
                {event.id}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Created</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {formatDate(event.createdAt, dateFormatter)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Processed</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {formatDate(event.processedAt, dateFormatter)}
              </dd>
            </div>
            {event.nextAttemptAt && (
              <div>
                <dt className="text-muted">Next attempt scheduled</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(event.nextAttemptAt, dateFormatter)}
                </dd>
              </div>
            )}
            {latestExecution && (
              <div>
                <dt className="text-muted">Latest attempt</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  #{latestExecution.attemptNumber}
                </dd>
              </div>
            )}
          </dl>
        </section>

        {uncertainExecutions.length > 0 && (
          <p className="text-xs leading-5 text-warning">
            {uncertainExecutions.length} attempt
            {uncertainExecutions.length === 1 ? "" : "s"} may have an
            unconfirmed email outcome. Automatic retry safety has not been
            established for these attempts.
          </p>
        )}
      </div>
    </div>
  );
}

export function AutomationCenterClient({
  data,
}: {
  data: AutomationPageData;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(data.search);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: data.timezone,
      }),
    [data.timezone],
  );

  useEffect(() => {
    const nextSearch = search.trim().slice(0, 120);
    const currentSearch = searchParams.get("q") ?? "";

    if (nextSearch === currentSearch) return;

    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (nextSearch) params.set("q", nextSearch);
      else params.delete("q");

      params.set("page", "1");

      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [search, searchParams, pathname, router]);

  function navigateWithQuery(
    patch: Record<string, string | null>,
    method: "push" | "replace" = "push",
  ) {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(patch)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }

    const query = params.toString();
    const href = query ? `${pathname}?${query}` : pathname;

    if (method === "replace") {
      router.replace(href, { scroll: false });
    } else {
      router.push(href, { scroll: false });
    }
  }

  function chooseStatus(nextStatus: string) {
    navigateWithQuery({
      status: nextStatus === "All" ? null : nextStatus,
      page: "1",
    });
  }

  function chooseEventType(nextEventType: string) {
    navigateWithQuery({
      eventType: nextEventType === "All" ? null : nextEventType,
      page: "1",
    });
  }

  function chooseEmailStatus(nextStatus: string) {
    navigateWithQuery({
      emailStatus:
        data.emailStatusFilter === nextStatus ? null : nextStatus,
      page: "1",
    });
  }

  function resetFilters() {
    setSearch("");
    navigateWithQuery({
      q: null,
      status: null,
      eventType: null,
      emailStatus: null,
      includeDeleted: null,
      page: "1",
    });
  }

  function goToPage(nextPage: number) {
    navigateWithQuery({
      page: String(Math.min(Math.max(1, nextPage), data.pageCount)),
    });
  }

  function toggleSortDirection() {
    navigateWithQuery({
      dir: data.sortDirection === "desc" ? "asc" : "desc",
      page: "1",
    });
  }

  function toggleExpanded(eventId: string) {
    setExpandedId((previous) =>
      previous === eventId ? null : eventId,
    );
  }

  const activeFilters =
    search.trim().length > 0 ||
    data.statusFilter !== "All" ||
    data.eventTypeFilter !== "All" ||
    data.emailStatusFilter !== "All" ||
    data.includeDeleted;

  const pendingCount = data.summary.events.PENDING;
  const activeCount =
    data.summary.events.DISPATCHING +
    data.summary.events.AWAITING_CALLBACK;

  const succeededCount = data.summary.events.SUCCEEDED;
  const failedCount = data.summary.events.FAILED;
  const completedCount = succeededCount + failedCount;
  const successRate =
    completedCount > 0
      ? (succeededCount / completedCount) * 100
      : null;

  const rangeStart =
    data.totalFiltered === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const rangeEnd = Math.min(
    data.page * data.pageSize,
    data.totalFiltered,
  );

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6">
      <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-primary-soft">
              <Workflow size={14} aria-hidden="true" />
            </span>
            Operations
            <span className="text-muted">/</span>
            Automation
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Automation Center
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Monitor event processing, inspect execution attempts, and review
            email delivery outcomes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground shadow-sm transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:self-auto"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh activity
        </button>
      </header>

      <section
        className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-sm sm:grid-cols-2 xl:grid-cols-5"
        aria-label="Automation overview"
      >
        <MetricCard
          label="Total events"
          value={data.summary.totalEvents}
          description={
            data.includeDeleted
              ? "Including archived lead events"
              : "Active lead events"
          }
          icon={Workflow}
          tone="bg-primary-soft text-primary"
        />
        <MetricCard
          label="Pending"
          value={pendingCount}
          description="Waiting for the next dispatch"
          icon={Clock3}
          tone="bg-primary-soft text-primary"
        />
        <MetricCard
          label="In progress"
          value={activeCount}
          description="Dispatching or awaiting callback"
          icon={RefreshCw}
          tone="bg-solar-accent-soft text-solar-accent-foreground"
        />
        <MetricCard
          label="Succeeded"
          value={succeededCount}
          description={
            successRate === null
              ? "No completed events"
              : `${successRate.toFixed(1)}% success rate`
          }
          icon={CheckCircle2}
          tone="bg-success-soft text-success"
        />
        <MetricCard
          label="Failed"
          value={failedCount}
          description="Events in a terminal failed state"
          icon={AlertCircle}
          tone="bg-danger-soft text-danger"
        />
      </section>

      <section
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
        aria-label="Email delivery overview"
      >
        <div className="flex flex-col gap-1 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Email delivery
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Provider delivery records and events without email records.
            </p>
          </div>
          <span className="text-xs tabular-nums text-muted">
            {Object.values(data.summary.emailDeliveries)
              .reduce((total, count) => total + count, 0)
              .toLocaleString()}{" "}
            delivery records
          </span>
        </div>

        <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <MetricCard
            label="Pending"
            value={data.summary.emailDeliveries.PENDING}
            description="Awaiting provider result"
            icon={Clock3}
            tone="bg-primary-soft text-primary"
            onClick={() => chooseEmailStatus("PENDING")}
            selected={data.emailStatusFilter === "PENDING"}
          />
          <MetricCard
            label="Sent"
            value={data.summary.emailDeliveries.SENT}
            description="Accepted by provider"
            icon={Mail}
            tone="bg-primary-soft text-primary"
            onClick={() => chooseEmailStatus("SENT")}
            selected={data.emailStatusFilter === "SENT"}
          />
          <MetricCard
            label="Delivered"
            value={data.summary.emailDeliveries.DELIVERED}
            description="Provider confirmed delivery"
            icon={CheckCircle2}
            tone="bg-success-soft text-success"
            onClick={() => chooseEmailStatus("DELIVERED")}
            selected={data.emailStatusFilter === "DELIVERED"}
          />
          <MetricCard
            label="Bounced"
            value={data.summary.emailDeliveries.BOUNCED}
            description="Bounce recorded by provider"
            icon={AlertCircle}
            tone="bg-warning-soft text-warning"
            onClick={() => chooseEmailStatus("BOUNCED")}
            selected={data.emailStatusFilter === "BOUNCED"}
          />
          <MetricCard
            label="Failed"
            value={data.summary.emailDeliveries.FAILED}
            description="Delivery failure recorded"
            icon={X}
            tone="bg-danger-soft text-danger"
            onClick={() => chooseEmailStatus("FAILED")}
            selected={data.emailStatusFilter === "FAILED"}
          />
          <MetricCard
            label="Suppressed"
            value={data.summary.emailDeliveries.SUPPRESSED}
            description="Suppressed by delivery rules"
            icon={Archive}
            tone="bg-background text-muted"
            onClick={() => chooseEmailStatus("SUPPRESSED")}
            selected={data.emailStatusFilter === "SUPPRESSED"}
          />
          <MetricCard
            label="Not tracked"
            value={data.summary.eventsWithoutEmailDelivery}
            description="Events without email records"
            icon={Workflow}
            tone="bg-background text-muted"
            onClick={() => chooseEmailStatus("NOT_TRACKED")}
            selected={data.emailStatusFilter === "NOT_TRACKED"}
          />
        </div>

        <p className="border-t border-border px-4 py-2.5 text-[11px] leading-5 text-muted sm:px-5">
          Sent confirms provider acceptance, not inbox delivery. Delivered
          appears only when a delivery confirmation is recorded.
        </p>
      </section>

      <section
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
        aria-label="Automation execution history"
      >
        <div className="border-b border-border px-4 pt-4 sm:px-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Execution history
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Outbox events, worker attempts, callbacks, and email records.
              </p>
            </div>
            <span className="mt-1 text-xs tabular-nums text-muted sm:mt-0">
              {data.totalFiltered.toLocaleString()} of{" "}
              {data.summary.totalEvents.toLocaleString()} events
            </span>
          </div>

          <div className="mt-4 flex gap-1 overflow-x-auto border-b border-transparent [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STATUS_TABS.map((tab) => {
              const active = data.statusFilter === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => chooseStatus(tab.value)}
                  aria-pressed={active}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-muted hover:text-foreground"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active
                        ? "bg-primary-soft text-primary"
                        : "bg-background text-muted"
                    }`}
                  >
                    {tab.count(data).toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-border bg-background/60 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <label className="relative block w-full sm:max-w-[360px]">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search events, customers, or IDs..."
              aria-label="Search automation events"
              className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-9 text-sm text-foreground outline-none transition placeholder:text-muted/80 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-background hover:text-foreground"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs text-muted">
              <span>Event type</span>
              <select
                value={data.eventTypeFilter}
                onChange={(event) => chooseEventType(event.target.value)}
                aria-label="Filter by event type"
                className="max-w-[190px] bg-transparent text-sm font-medium text-foreground outline-none"
              >
                <option value="All">All event types</option>
                {data.eventTypeOptions.map((eventType) => (
                  <option key={eventType} value={eventType}>
                    {formatEventType(eventType)}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() =>
                navigateWithQuery({
                  includeDeleted: data.includeDeleted ? null : "true",
                  page: "1",
                })
              }
              aria-pressed={data.includeDeleted}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                data.includeDeleted
                  ? "border-warning/30 bg-warning-soft text-warning"
                  : "border-border bg-surface text-muted hover:bg-background hover:text-foreground"
              }`}
            >
              <Archive size={14} aria-hidden="true" />
              {data.includeDeleted ? "Hide archived leads" : "Show archived leads"}
            </button>

            <label className="flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs text-muted">
              <span>Order</span>
              <button
                type="button"
                onClick={toggleSortDirection}
                aria-label={`Sort by created date ${data.sortDirection === "desc" ? "ascending" : "descending"}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
              >
                Created
                {data.sortDirection === "desc" ? (
                  <ArrowDown size={14} aria-hidden="true" />
                ) : (
                  <ArrowUp size={14} aria-hidden="true" />
                )}
              </button>
            </label>

            {activeFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Reset filters
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {data.events.length > 0 ? (
          <>
            <div className="space-y-3" aria-label="Automation events">
              {data.events.map((event) => {
                const expanded = expandedId === event.id;
                const latestExecution = event.executions[0];
                const latestDelivery = event.emailDeliveries[0];

                return (
                  <AutomationEventCard
                    key={event.id}
                    eventId={event.id}
                    eventType={event.eventType}
                    status={event.status}
                    attempts={event.attempts}
                    activityLabel={formatDate(
                      latestExecution?.finishedAt ??
                        latestExecution?.dispatchedAt ??
                        latestExecution?.startedAt ??
                        event.createdAt,
                      dateFormatter,
                    )}
                    lead={event.lead}
                    latestExecution={
                      latestExecution
                        ? {
                            attemptNumber: latestExecution.attemptNumber,
                            status: latestExecution.status,
                          }
                        : null
                    }
                    emailStatus={latestDelivery?.status ?? null}
                    expanded={expanded}
                    onToggle={() => toggleExpanded(event.id)}
                  >
                    <EventDetails
                      event={event}
                      dateFormatter={dateFormatter}
                    />
                  </AutomationEventCard>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 border-t border-border bg-background/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-muted">
                Showing{" "}
                <span className="font-semibold tabular-nums text-foreground">
                  {rangeStart}–{rangeEnd}
                </span>{" "}
                of{" "}
                <span className="font-semibold tabular-nums text-foreground">
                  {data.totalFiltered}
                </span>{" "}
                events
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <label className="flex items-center gap-2 text-xs text-muted">
                  Rows per page
                  <select
                    value={data.pageSize}
                    onChange={(event) =>
                      navigateWithQuery({
                        pageSize: event.target.value,
                        page: "1",
                      })
                    }
                    aria-label="Rows per page"
                    className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground outline-none focus:border-primary"
                  >
                    {[10, 20, 30, 50].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>

                <span className="min-w-[88px] text-center text-xs font-medium tabular-nums text-muted">
                  Page {data.page} of {Math.max(1, data.pageCount)}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToPage(data.page - 1)}
                    disabled={data.page <= 1}
                    aria-label="Previous page"
                    className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface text-muted transition hover:bg-background hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage(data.page + 1)}
                    disabled={data.page >= data.pageCount}
                    aria-label="Next page"
                    className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface text-muted transition hover:bg-background hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-border bg-background text-muted">
              {data.summary.totalEvents === 0 ? (
                <Workflow size={20} />
              ) : (
                <Search size={20} />
              )}
            </span>
            <h3 className="mt-4 text-sm font-semibold text-foreground">
              {data.summary.totalEvents === 0
                ? "No automation events yet"
                : "No events match these filters"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
              {data.summary.totalEvents === 0
                ? "Outbox events and execution history will appear here when automations are triggered."
                : "Try another search term or clear the active filters to see more events."}
            </p>
            {activeFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground transition hover:bg-background"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 text-[11px] leading-5 text-muted">
        <ExternalLink
          size={13}
          className="mt-0.5 shrink-0"
          aria-hidden="true"
        />
        Email status reflects the provider information currently recorded by
        QuoteFlow. A SENT status confirms provider acceptance, not inbox
        delivery. Delivery, bounce, and suppression tracking depend on provider
        events.
      </p>
    </div>
  );
}
