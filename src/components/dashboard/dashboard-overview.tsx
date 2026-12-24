import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { leadStatusStyles } from "@/lib/leads/status-styles";
import type { LeadStatus } from "@/lib/leads/queries";
import type { getDashboardData } from "@/lib/dashboard/queries";

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

type MetricTone = "primary" | "success" | "warning" | "danger";

const numberFormatter = new Intl.NumberFormat("de-DE");
const energyFormatter = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 0,
});

const stageDefinitions: {
  key: LeadStatus;
  label: string;
  color: string;
  dot: string;
}[] = [
  { key: "NEW", label: "New", color: "bg-primary", dot: "bg-primary" },
  {
    key: "CONTACTED",
    label: "Contacted",
    color: "bg-primary/55",
    dot: "bg-primary/70",
  },
  {
    key: "QUALIFIED",
    label: "Qualified",
    color: "bg-success",
    dot: "bg-success",
  },
  {
    key: "PROPOSAL_SENT",
    label: "Proposal sent",
    color: "bg-solar-accent",
    dot: "bg-solar-accent",
  },
  { key: "WON", label: "Won", color: "bg-success/65", dot: "bg-success/70" },
  { key: "LOST", label: "Lost", color: "bg-danger/75", dot: "bg-danger" },
];

const statusLabels: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal sent",
  WON: "Won",
  LOST: "Lost",
};

const toneStyles: Record<MetricTone, { icon: string; accent: string }> = {
  primary: {
    icon: "bg-primary-soft text-primary",
    accent: "bg-primary",
  },
  success: {
    icon: "bg-success-soft text-success",
    accent: "bg-success",
  },
  warning: {
    icon: "bg-warning-soft text-warning",
    accent: "bg-warning",
  },
  danger: {
    icon: "bg-danger-soft text-danger",
    accent: "bg-danger",
  },
};

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-base font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary transition hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {action.label}
          <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  href,
}: {
  label: string;
  value: number;
  detail: string;
  icon: LucideIcon;
  tone: MetricTone;
  href: string;
}) {
  const styles = toneStyles[tone];

  return (
    <Link
      href={href}
      className="group relative flex min-h-36 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.025)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_12px_28px_rgba(23,43,42,0.07)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span
        className={`absolute inset-y-5 left-0 w-[3px] rounded-r-full ${styles.accent} opacity-80`}
        aria-hidden="true"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className={`flex size-9 items-center justify-center rounded-xl ${styles.icon}`}>
          <Icon size={17} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-4 text-[30px] font-semibold leading-none tracking-tight text-foreground tabular-nums">
        {numberFormatter.format(value)}
      </p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <p className="text-[11px] leading-4 text-muted-foreground">{detail}</p>
        <ChevronRight
          size={15}
          className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
        />
      </div>
    </Link>
  );
}

function PipelineCard({ data }: { data: DashboardData }) {
  const total = Object.values(data.leadCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.025)] sm:p-6">
      <SectionHeading
        eyebrow="Sales pipeline"
        title="Lead distribution"
        description="All non-deleted leads, grouped by sales stage."
        action={{ href: "/leads", label: "Manage leads" }}
      />

      {total > 0 ? (
        <>
          <div
            className="mt-6 flex h-3.5 overflow-hidden rounded-full bg-surface-muted"
            role="img"
            aria-label={stageDefinitions
              .map((stage) => `${stage.label}: ${data.leadCounts[stage.key]}`)
              .join(", ")}
          >
            {stageDefinitions.map((stage) => {
              const count = data.leadCounts[stage.key];
              if (count === 0) return null;

              return (
                <div
                  key={stage.key}
                  className={`${stage.color} transition-[width] duration-500`}
                  style={{ width: `${(count / total) * 100}%` }}
                  title={`${stage.label}: ${count}`}
                />
              );
            })}
          </div>

          <div className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {stageDefinitions.map((stage) => {
              const count = data.leadCounts[stage.key];
              const percentage = (count / total) * 100;

              return (
                <div key={stage.key} className="min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-foreground">
                      <span className={`size-2 shrink-0 rounded-full ${stage.dot}`} />
                      <span className="truncate">{stage.label}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted">
                      {numberFormatter.format(count)}
                      <span aria-hidden="true" className="text-muted-foreground/60">·</span>
                      <span className="text-muted-foreground">
                        {percentage.toFixed(0)}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full ${stage.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <p className="text-[11px] text-muted-foreground">
              {numberFormatter.format(total)} total records · Deleted records excluded
            </p>
            <span className="text-[11px] font-medium text-muted">
              All-time distribution
            </span>
          </div>
        </>
      ) : (
        <EmptyState
          icon={Users}
          title="Your pipeline is ready"
          description="New quote requests will appear here as soon as customers submit them."
          action={{ href: "/leads", label: "Open leads" }}
        />
      )}
    </section>
  );
}

function AttentionCard({ data }: { data: DashboardData }) {
  const hasOverdue = data.metrics.overdueFollowUps > 0;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.025)] sm:p-6">
      <SectionHeading
        eyebrow="Team focus"
        title="Needs attention"
        description="Keep important customer conversations moving."
      />

      <div className="mt-5 rounded-xl border border-border bg-background p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">Overdue follow-ups</p>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              Tasks that have passed their scheduled due date.
            </p>
          </div>
          <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${hasOverdue ? "bg-danger-soft text-danger" : "bg-success-soft text-success"}`}>
            {hasOverdue ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          </span>
        </div>
        <p className={`mt-4 text-3xl font-semibold tracking-tight tabular-nums ${hasOverdue ? "text-danger" : "text-foreground"}`}>
          {numberFormatter.format(data.metrics.overdueFollowUps)}
        </p>
        <Link
          href="/follow-ups"
          className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Review tasks <ArrowRight size={14} />
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border p-3.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-warning-soft text-warning">
            <CalendarClock size={16} />
          </span>
          <p className="mt-3 text-xl font-semibold tabular-nums text-foreground">
            {numberFormatter.format(data.metrics.openFollowUps)}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-muted">Open tasks</p>
        </div>
        <div className="rounded-xl border border-border p-3.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-success-soft text-success">
            <CheckCircle2 size={16} />
          </span>
          <p className="mt-3 text-xl font-semibold tabular-nums text-foreground">
            {numberFormatter.format(data.leadCounts.WON)}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-muted">Won leads</p>
        </div>
      </div>

      <p className="mt-4 text-[10px] leading-4 text-muted-foreground">
        Counts update from the live workspace database.
      </p>
    </section>
  );
}

function RecentLeadsCard({
  data,
  dateFormatter,
}: {
  data: DashboardData;
  dateFormatter: Intl.DateTimeFormat;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.025)]">
      <div className="px-5 py-5 sm:px-6">
        <SectionHeading
          eyebrow="Incoming requests"
          title="Recent leads"
          description="The latest solar quote requests received by your team."
          action={{ href: "/leads", label: "All leads" }}
        />
      </div>

      {data.recentLeads.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-left">
              <thead>
                <tr className="border-y border-border bg-background/80">
                  {[
                    "Customer",
                    "Location",
                    "Annual usage",
                    "Status",
                    "Received",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground first:pl-6 last:pr-6"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.recentLeads.map((lead) => (
                  <tr key={lead.id} className="group transition-colors hover:bg-background/80">
                    <td className="px-5 py-4 first:pl-6">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="inline-flex max-w-[230px] items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-xs font-semibold text-primary">
                          {lead.name
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0]?.toUpperCase())
                            .join("")}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-foreground group-hover:text-primary">
                            {lead.name}
                          </span>
                          <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                            {lead.email}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                        <MapPin size={13} className="shrink-0 text-muted-foreground" />
                        {lead.city}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs tabular-nums text-muted">
                      {energyFormatter.format(lead.annual_electricity_consumption_kwh)} kWh
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${leadStatusStyles[lead.status]}`}>
                        {statusLabels[lead.status]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {dateFormatter.format(new Date(lead.created_at))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5 sm:px-6">
            <p className="text-[11px] text-muted-foreground">
              Showing the 5 most recently created leads.
            </p>
            <Link
              href="/leads"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary-hover"
            >
              Open lead manager <ChevronRight size={13} />
            </Link>
          </div>
        </>
      ) : (
        <div className="px-5 pb-7 sm:px-6">
          <EmptyState
            icon={Users}
            title="No leads yet"
            description="New quote requests will appear here when customers submit your quote form."
            action={{ href: "/leads", label: "Open lead manager" }}
          />
        </div>
      )}
    </section>
  );
}

function UpcomingFollowUpsCard({
  data,
  now,
  timezone,
  dateFormatter,
  timeFormatter,
  dayFormatter,
}: {
  data: DashboardData;
  now: Date;
  timezone: string;
  dateFormatter: Intl.DateTimeFormat;
  timeFormatter: Intl.DateTimeFormat;
  dayFormatter: Intl.DateTimeFormat;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.025)] sm:p-6">
      <SectionHeading
        eyebrow="Next actions"
        title="Upcoming follow-ups"
        description="The next customer actions, ordered by due date."
        action={{ href: "/follow-ups", label: "All tasks" }}
      />

      {data.upcomingFollowUps.length > 0 ? (
        <div className="mt-5 space-y-1">
          {data.upcomingFollowUps.map((task) => {
            const dueAt = new Date(task.due_at);
            const overdue = dueAt.getTime() < now.getTime();
            const dueToday =
              dayFormatter.format(dueAt) === dayFormatter.format(now);
            const dueLabel = overdue ? "Overdue" : dueToday ? "Due today" : dateFormatter.format(dueAt);
            const taskState = task.status === "IN_PROGRESS" ? "In progress" : "Pending";
            const dueTone = overdue ? "text-danger" : dueToday ? "text-warning" : "text-muted-foreground";
            const iconTone = overdue ? "bg-danger-soft text-danger" : dueToday ? "bg-warning-soft text-warning" : "bg-primary-soft text-primary";

            return (
              <Link
                key={task.id}
                href={`/leads/${task.lead.id}`}
                className="group flex min-w-0 items-start gap-3 rounded-xl px-2.5 py-3 transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
                  {overdue ? <AlertCircle size={16} /> : <CalendarClock size={16} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-foreground group-hover:text-primary">
                    {task.title}
                  </span>
                  <span className="mt-1 block truncate text-[11px] text-muted">
                    {task.lead.name} · {task.lead.city}
                  </span>
                  <span className={`mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold ${dueTone}`}>
                    <Clock3 size={12} />
                    {taskState} · {dueLabel} · {timeFormatter.format(dueAt)}
                  </span>
                </span>
                <ChevronRight size={15} className="mt-2 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={CheckCircle2}
          title="You're all caught up"
          description="There are no open follow-up tasks at the moment."
          action={{ href: "/follow-ups", label: "Open follow-ups" }}
        />
      )}

      <div className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-[10px] text-muted-foreground">
        <CalendarDays size={13} />
        Dates and times shown in {timezone}.
      </div>
    </section>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action: { href: string; label: string };
}) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center px-4 py-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-xl bg-surface-muted text-muted">
        <Icon size={19} />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-5 text-muted">{description}</p>
      <Link
        href={action.href}
        className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-primary transition hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {action.label} <ArrowRight size={13} />
      </Link>
    </div>
  );
}

function EmailDeliveryCard({
  counts,
}: {
  counts: DashboardData["emailDeliveryCounts"];
}) {
  const statuses = [
    {
      key: "PENDING",
      label: "Pending",
      detail: "Waiting or retrying",
      dot: "bg-warning",
    },
    {
      key: "SENT",
      label: "Sent",
      detail: "Accepted by Gmail",
      dot: "bg-primary",
    },
    {
      key: "DELIVERED",
      label: "Delivered",
      detail: "Delivery confirmed",
      dot: "bg-success",
    },
    {
      key: "BOUNCED",
      label: "Bounced",
      detail: "Rejected after sending",
      dot: "bg-danger",
    },
    {
      key: "FAILED",
      label: "Failed",
      detail: "Sending unsuccessful",
      dot: "bg-danger",
    },
    {
      key: "SUPPRESSED",
      label: "Suppressed",
      detail: "Skipped from sending",
      dot: "bg-muted-foreground",
    },
  ] as const;

  const total = Object.values(counts).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.025)] sm:p-6">
      <SectionHeading
        eyebrow="Notifications"
        title="Email delivery"
        description="Track quote-request notification emails and their current status."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {statuses.map((status) => (
          <div
            key={status.key}
            className="min-w-0 rounded-xl border border-border p-3.5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`size-2 shrink-0 rounded-full ${status.dot}`}
                aria-hidden="true"
              />
              <span className="truncate text-xs font-medium text-foreground">
                {status.label}
              </span>
            </div>

            <p className="mt-3 text-2xl font-semibold leading-none tracking-tight text-foreground tabular-nums">
              {numberFormatter.format(counts[status.key])}
            </p>

            <p className="mt-2 text-[10px] leading-4 text-muted">
              {status.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p className="text-[10px] leading-4 text-muted-foreground">
          Sent means Gmail accepted the message. Delivery, bounce and suppression event syncing is not integrated yet.
        </p>
        <p className="text-[10px] font-medium tabular-nums text-muted-foreground">
          {numberFormatter.format(total)} tracked emails
        </p>
      </div>
    </section>
  );
}

export function DashboardOverview({ data }: { data: DashboardData }) {
  const now = new Date();
  const timezone = data.timezone;
  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const dayFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const metrics = [
    {
      label: "New leads",
      value: data.metrics.newLeads,
      detail: "Received in the last 30 days",
      icon: Users,
      tone: "primary" as const,
      href: "/leads",
    },
    {
      label: "Qualified leads",
      value: data.metrics.qualifiedLeads,
      detail: "Currently qualified",
      icon: CheckCircle2,
      tone: "success" as const,
      href: "/leads?status=QUALIFIED",
    },
    {
      label: "Open follow-ups",
      value: data.metrics.openFollowUps,
      detail: "Pending or in progress",
      icon: CalendarClock,
      tone: "warning" as const,
      href: "/follow-ups",
    },
    {
      label: "Overdue tasks",
      value: data.metrics.overdueFollowUps,
      detail: "Past their scheduled due date",
      icon: AlertCircle,
      tone: "danger" as const,
      href: "/follow-ups",
    },
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] space-y-6">
        <section className="relative isolate overflow-hidden rounded-2xl bg-[linear-gradient(115deg,#155E63_0%,#124E52_58%,#0F4145_100%)] px-5 py-6 text-white shadow-[0_12px_32px_rgba(21,94,99,0.12)] sm:px-7 sm:py-7 lg:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-32 -z-10 size-80 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-20 -z-10 size-56 rounded-full border border-white/10"
          />
          <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-white/85">
                <Sun size={13} /> Solar operations workspace
              </div>
              <h1 className="mt-5 max-w-xl text-[27px] font-semibold leading-tight tracking-[-0.035em] sm:text-[34px]">
                Keep every solar enquiry moving.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
                Your live view of incoming quote requests, sales progress and the next actions your team needs to take.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/leads"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-primary shadow-sm transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                >
                  Open lead manager <ArrowRight size={14} />
                </Link>
                <Link
                  href="/follow-ups"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Review follow-ups
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[390px]">
              <HeroStat label="Total leads" value={numberFormatter.format(Object.values(data.leadCounts).reduce((sum, count) => sum + count, 0))} />
              <HeroStat label="Won" value={numberFormatter.format(data.leadCounts.WON)} />
              <div className="col-span-2 sm:col-span-1">
                <HeroStat label="Needs attention" value={numberFormatter.format(data.metrics.overdueFollowUps)} alert={data.metrics.overdueFollowUps > 0} />
              </div>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-[10px] text-white/65">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#9DE2BC] shadow-[0_0_0_3px_rgba(157,226,188,0.12)]" />
              Live workspace data
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={12} />
              {dateFormatter.format(now)} · {timezone}
            </span>
          </div>
        </section>

        <section aria-label="Key performance indicators">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Performance snapshot</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">Operational metrics from your database</p>
            </div>
            <span className="hidden items-center gap-1.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
              <Clock3 size={12} /> New leads: last 30 days
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
        </section>

        <EmailDeliveryCard counts={data.emailDeliveryCounts} />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(310px,0.85fr)]">
          <PipelineCard data={data} />
          <AttentionCard data={data} />
        </div>

        <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1.55fr)_minmax(350px,0.85fr)]">
          <RecentLeadsCard data={data} dateFormatter={dateFormatter} />
          <UpcomingFollowUpsCard
            data={data}
            now={now}
            timezone={timezone}
            dateFormatter={dateFormatter}
            timeFormatter={timeFormatter}
            dayFormatter={dayFormatter}
          />
        </div>
      </div>
    </AppShell>
  );
}

function HeroStat({
  label,
  value,
  alert = false,
}: {
  label: string;
  value: string;
  alert?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-3.5 backdrop-blur-sm sm:px-4">
      <p className="text-[10px] font-medium text-white/65">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${alert ? "text-[#FFD2CD]" : "text-white"}`}>
        {value}
      </p>
    </div>
  );
}
