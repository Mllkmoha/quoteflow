import {
  CalendarClock,
  CheckCircle2,
  Clock3,
  TrendingUp,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

const metrics = [
  {
    label: "New leads",
    value: "24",
    comparison: "+12.5%",
    description: "vs. previous 30 days",
    icon: Users,
    tone: "primary",
  },
  {
    label: "Qualified leads",
    value: "18",
    comparison: "+8.2%",
    description: "vs. previous 30 days",
    icon: CheckCircle2,
    tone: "success",
  },
  {
    label: "Follow-ups due",
    value: "07",
    comparison: "3 overdue",
    description: "Requires attention",
    icon: CalendarClock,
    tone: "warning",
  },
  {
    label: "Estimated pipeline",
    value: "€186,400",
    comparison: "+16.4%",
    description: "vs. previous 30 days",
    icon: TrendingUp,
    tone: "neutral",
  },
];

const leads = [
  {
    name: "Mia Schneider",
    email: "mia.schneider@example.com",
    location: "Hamburg",
    consumption: "4,200 kWh",
    status: "New",
    tone: "primary",
  },
  {
    name: "Felix Wagner",
    email: "felix.wagner@example.com",
    location: "Berlin",
    consumption: "5,100 kWh",
    status: "Qualified",
    tone: "success",
  },
  {
    name: "Clara Fischer",
    email: "clara.fischer@example.com",
    location: "Munich",
    consumption: "3,800 kWh",
    status: "Contacted",
    tone: "neutral",
  },
  {
    name: "Jonas Becker",
    email: "jonas.becker@example.com",
    location: "Frankfurt",
    consumption: "6,300 kWh",
    status: "Needs info",
    tone: "warning",
  },
];

const pipeline = [
  { label: "New request", count: 24, percentage: 100 },
  { label: "Contacted", count: 18, percentage: 75 },
  { label: "Qualified", count: 12, percentage: 50 },
  { label: "Proposal sent", count: 7, percentage: 29 },
  { label: "Won", count: 3, percentage: 12 },
];

const followUps = [
  {
    name: "Mia Schneider",
    task: "Initial consultation",
    date: "Today",
    time: "10:30",
    tone: "warning",
  },
  {
    name: "Felix Wagner",
    task: "Prepare proposal",
    date: "Today",
    time: "14:00",
    tone: "primary",
  },
  {
    name: "Clara Fischer",
    task: "Second contact",
    date: "Tomorrow",
    time: "09:00",
    tone: "neutral",
  },
];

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

export default function Home() {
  return (
    <AppShell>
      <div className="space-y-7">
        {/* Page heading */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-primary">
              SOLAR OPERATIONS
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              Overview
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Monitor your leads, sales pipeline and upcoming activities.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-muted">
            <Clock3 size={15} />
            Last 30 days
          </span>
        </section>

        {/* Demo data notice */}
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-solar-accent/40 bg-solar-accent-soft px-4 py-3"
        >
          <span className="mt-0.5 text-solar-accent-foreground">
            <TrendingUp size={17} />
          </span>
          <p className="text-xs leading-5 text-solar-accent-foreground">
            <strong className="font-semibold">Demo workspace.</strong>{" "}
            All figures and customer records on this dashboard are synthetic
            examples. No real customer data is connected yet.
          </p>
        </div>

        {/* Key metrics */}
        <section aria-label="Key performance indicators">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Performance snapshot
            </h2>
            <span className="text-[11px] text-muted-foreground">
              Illustrative data
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              const iconTone = {
                primary: "bg-primary-soft text-primary",
                success: "bg-success-soft text-success",
                warning: "bg-warning-soft text-warning",
                neutral: "bg-surface-muted text-muted",
              }[metric.tone];

              return (
                <article
                  key={metric.label}
                  className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted">{metric.label}</p>
                    <span className={`flex size-9 items-center justify-center rounded-lg ${iconTone}`}>
                      <Icon size={18} strokeWidth={1.8} />
                    </span>
                  </div>

                  <p className="mt-4 text-[26px] font-semibold tracking-tight text-foreground tabular-nums">
                    {metric.value}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-semibold ${
                      metric.tone === "warning"
                        ? "text-warning"
                        : metric.tone === "neutral"
                          ? "text-muted"
                          : "text-success"
                    }`}>
                      {metric.comparison}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {metric.description}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Main dashboard content */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
          {/* Recent leads */}
          <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <SectionHeading
                title="Recent leads"
                description="Latest residential quote requests"
              />
              <span className="rounded-lg bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted">
                4 examples
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse text-left">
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
                  {leads.map((lead) => (
                    <tr key={lead.email} className="transition-colors hover:bg-background">
                      <td className="px-5 py-4">
                        <p className="text-xs font-semibold text-foreground">
                          {lead.name}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {lead.email}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        {lead.location}
                      </td>
                      <td className="px-4 py-4 text-xs tabular-nums text-muted">
                        {lead.consumption}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            lead.tone === "primary"
                              ? "bg-primary-soft text-primary"
                              : lead.tone === "success"
                                ? "bg-success-soft text-success"
                                : lead.tone === "warning"
                                  ? "bg-warning-soft text-warning"
                                  : "bg-surface-muted text-muted"
                          }`}
                        >
                          {lead.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-5 py-3">
              <p className="text-[11px] text-muted-foreground">
                Showing illustrative customer records only.
              </p>
            </div>
          </section>

          {/* Pipeline */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <SectionHeading
              title="Pipeline overview"
              description="Lead progression by stage"
            />

            <div className="mt-6 space-y-5">
              {pipeline.map((stage, index) => (
                <div key={stage.label}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">
                      {stage.label}
                    </span>
                    <span className="text-xs tabular-nums text-muted">
                      {stage.count}
                    </span>
                  </div>

                  <div
                    className="h-2 overflow-hidden rounded-full bg-surface-muted"
                    role="progressbar"
                    aria-label={`${stage.label} share of new requests`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={stage.percentage}
                  >
                    <div
                      className={`h-full rounded-full ${
                        index === 0
                          ? "bg-primary"
                          : index === 1
                            ? "bg-primary/75"
                            : index === 2
                              ? "bg-solar-accent"
                              : index === 3
                                ? "bg-success/75"
                                : "bg-success"
                      }`}
                      style={{ width: `${stage.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">
              Example pipeline figures. Stage counts will be calculated from
              the database once lead management is connected.
            </p>
          </section>
        </div>

        {/* Follow-ups */}
        <section className="rounded-xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-4">
            <SectionHeading
              title="Upcoming follow-ups"
              description="Example tasks requiring attention"
            />
          </div>

          <div className="divide-y divide-border sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {followUps.map((followUp) => (
              <article key={`${followUp.name}-${followUp.task}`} className="flex items-start gap-3 px-5 py-4">
                <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${
                  followUp.tone === "warning"
                    ? "bg-warning-soft text-warning"
                    : followUp.tone === "primary"
                      ? "bg-primary-soft text-primary"
                      : "bg-surface-muted text-muted"
                }`}>
                  <CalendarClock size={17} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {followUp.name}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-muted">
                    {followUp.task}
                  </p>
                  <p className="mt-2 text-[10px] font-medium text-muted-foreground">
                    {followUp.date} · {followUp.time}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
