import Link from "next/link";
import { Suspense } from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { leadStatusStyles } from "@/lib/leads/status-styles";
import { getDashboardData } from "@/lib/dashboard/queries";

const leadStages = [
  { key: "NEW", label: "New", bar: "bg-primary" },
  { key: "CONTACTED", label: "Contacted", bar: "bg-primary/75" },
  { key: "QUALIFIED", label: "Qualified", bar: "bg-success" },
  {
    key: "PROPOSAL_SENT",
    label: "Proposal sent",
    bar: "bg-solar-accent",
  },
  { key: "WON", label: "Won", bar: "bg-success/75" },
  { key: "LOST", label: "Lost", bar: "bg-danger" },
] as const;

const statusLabels: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal sent",
  WON: "Won",
  LOST: "Lost",
};

const numberFormatter = new Intl.NumberFormat("en-US");

const consumptionFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const berlinDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const berlinTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const berlinDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function getFollowUpDateLabel(dueAt: Date, now: Date) {
  if (dueAt.getTime() < now.getTime()) {
    return "Overdue";
  }

  if (berlinDayFormatter.format(dueAt) === berlinDayFormatter.format(now)) {
    return "Due today";
  }

  return berlinDateFormatter.format(dueAt);
}

async function DashboardContent() {
  const data = await getDashboardData();
  const now = new Date();

  const totalLeads = Object.values(data.leadCounts).reduce(
    (total, count) => total + count,
    0,
  );

  const metrics = [
    {
      label: "New leads",
      value: data.metrics.newLeads,
      description: "Created in the last 30 days",
      icon: Users,
      tone: "primary",
    },
    {
      label: "Qualified leads",
      value: data.metrics.qualifiedLeads,
      description: "Currently in this stage",
      icon: CheckCircle2,
      tone: "success",
    },
    {
      label: "Open follow-ups",
      value: data.metrics.openFollowUps,
      description: "Pending or in progress",
      icon: CalendarClock,
      tone: "warning",
    },
    {
      label: "Overdue tasks",
      value: data.metrics.overdueFollowUps,
      description: "Past their due date",
      icon: AlertCircle,
      tone: "danger",
    },
  ] as const;

  return (
    <AppShell>
      <div className="space-y-7">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-primary">
              SOLAR OPERATIONS
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              Overview
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Monitor your leads, pipeline and upcoming activities.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-muted">
            <Clock3 size={15} />
            Last 30 days
          </span>
        </section>

        <section aria-label="Key performance indicators">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Performance snapshot
            </h2>
            <span className="text-[11px] text-muted-foreground">
              Live workspace data
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              const iconTone = {
                primary: "bg-primary-soft text-primary",
                success: "bg-success-soft text-success",
                warning: "bg-warning-soft text-warning",
                danger: "bg-danger-soft text-danger",
              }[metric.tone];

              return (
                <article
                  key={metric.label}
                  className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted">
                      {metric.label}
                    </p>
                    <span
                      className={`flex size-9 items-center justify-center rounded-lg ${iconTone}`}
                    >
                      <Icon size={18} strokeWidth={1.8} />
                    </span>
                  </div>

                  <p className="mt-4 text-[26px] font-semibold tracking-tight text-foreground tabular-nums">
                    {numberFormatter.format(metric.value)}
                  </p>

                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {metric.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
          <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <SectionHeading
                title="Recent leads"
                description="Your latest residential quote requests"
              />
              <Link
                href="/leads"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
              >
                View all
                <ArrowRight size={14} />
              </Link>
            </div>

            {data.recentLeads.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border bg-background">
                        <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Customer
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Location
                        </th>
                        <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Energy usage
                        </th>
                        <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border">
                      {data.recentLeads.map((lead) => (
                        <tr
                          key={lead.id}
                          className="transition-colors hover:bg-background"
                        >
                          <td className="px-5 py-4">
                            <Link
                              href={`/leads/${lead.id}`}
                              className="text-xs font-semibold text-foreground transition-colors hover:text-primary"
                            >
                              {lead.name}
                            </Link>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {lead.email}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-xs text-muted">
                            {lead.city}
                          </td>
                          <td className="px-4 py-4 text-xs tabular-nums text-muted">
                            {consumptionFormatter.format(
                              lead.annual_electricity_consumption_kwh,
                            )}{" "}
                            kWh
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${leadStatusStyles[lead.status]}`}
                            >
                              {statusLabels[lead.status]}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-border px-5 py-3">
                  <p className="text-[11px] text-muted-foreground">
                    Showing the 5 most recently created leads.
                  </p>
                </div>
              </>
            ) : (
              <div className="px-5 py-12 text-center">
                <Users
                  size={22}
                  className="mx-auto text-muted-foreground"
                />
                <p className="mt-3 text-sm font-medium text-foreground">
                  No leads yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  New quote requests will appear here.
                </p>
                <Link
                  href="/leads"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-hover"
                >
                  Open leads
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5">
            <SectionHeading
              title="Pipeline overview"
              description="Lead distribution by stage"
            />

            {totalLeads > 0 ? (
              <div className="mt-6 space-y-5">
                {leadStages.map((stage) => {
                  const count = data.leadCounts[stage.key];
                  const percentage = (count / totalLeads) * 100;

                  return (
                    <div key={stage.key}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-foreground">
                          {stage.label}
                        </span>
                        <span className="text-xs tabular-nums text-muted">
                          {numberFormatter.format(count)}
                          <span className="ml-2 text-muted-foreground">
                            {percentage.toFixed(0)}%
                          </span>
                        </span>
                      </div>

                      <div
                        className="h-2 overflow-hidden rounded-full bg-surface-muted"
                        role="progressbar"
                        aria-label={`${stage.label} share of all leads`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(percentage)}
                      >
                        <div
                          className={`h-full rounded-full transition-[width] ${stage.bar}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center">
                <Users
                  size={22}
                  className="mx-auto text-muted-foreground"
                />
                <p className="mt-3 text-sm font-medium text-foreground">
                  No pipeline data
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Lead stages will appear here as requests arrive.
                </p>
              </div>
            )}

            <p className="mt-6 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">
              {numberFormatter.format(totalLeads)} active leads across all
              stages. Deleted leads are excluded.
            </p>
          </section>
        </div>

        <section className="rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <SectionHeading
              title="Upcoming follow-ups"
              description="Open tasks ordered by due date"
            />
            <Link
              href="/follow-ups"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
            >
              View all
              <ArrowRight size={14} />
            </Link>
          </div>

          {data.upcomingFollowUps.length > 0 ? (
            <div className="divide-y divide-border sm:grid sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
              {data.upcomingFollowUps.map((followUp) => {
                const dueAt = new Date(followUp.due_at);
                const dateLabel = getFollowUpDateLabel(dueAt, now);
                const isOverdue = dateLabel === "Overdue";
                const isDueToday = dateLabel === "Due today";

                const iconTone = isOverdue
                  ? "bg-danger-soft text-danger"
                  : isDueToday
                    ? "bg-solar-accent-soft text-solar-accent-foreground"
                    : "bg-primary-soft text-primary";

                const dateTone = isOverdue
                  ? "text-danger"
                  : isDueToday
                    ? "text-warning"
                    : "text-muted-foreground";

                return (
                  <Link
                    key={followUp.id}
                    href={`/leads/${followUp.lead.id}`}
                    className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-background"
                  >
                    <span
                      className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${iconTone}`}
                    >
                      {isOverdue ? (
                        <AlertCircle size={17} />
                      ) : (
                        <CalendarClock size={17} />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {followUp.title}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-muted">
                        {followUp.lead.name} · {followUp.lead.city}
                      </p>
                      <p
                        className={`mt-2 text-[10px] font-semibold ${dateTone}`}
                      >
                        {dateLabel} · {berlinTimeFormatter.format(dueAt)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <CheckCircle2
                size={22}
                className="mx-auto text-success"
              />
              <p className="mt-3 text-sm font-medium text-foreground">
                No open follow-ups
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                You&apos;re all caught up. New tasks will appear here.
              </p>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}


export default function Home() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div
            className="flex min-h-[320px] items-center justify-center rounded-xl border border-border bg-surface"
            role="status"
          >
            <p className="text-sm text-muted">Loading dashboard...</p>
          </div>
        </AppShell>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
