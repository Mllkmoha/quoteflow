import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Hash,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  UserRound,
  Zap,
} from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { FollowUpTasks } from "@/components/leads/follow-up-tasks";
import { LeadStatusControl } from "@/components/leads/lead-status-control";
import { getLeadDetails } from "@/lib/leads/queries";

type LeadActivity = {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  userName: string | null;
};

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Berlin",
});

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/Berlin",
});

const dateLabelFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeZone: "Europe/Berlin",
});

const numberFormatter = new Intl.NumberFormat("de-DE");

const currencyFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

const propertyTypeLabels: Record<string, string> = {
  DETACHED_HOUSE: "Detached house",
  SEMI_DETACHED_HOUSE: "Semi-detached house",
  TERRACED_HOUSE: "Terraced house",
  APARTMENT: "Apartment",
  OTHER: "Other property type",
};

const sourceLabels: Record<string, string> = {
  WEBSITE: "Website enquiry",
  REFERRAL: "Referral",
  MANUAL: "Added manually",
  OTHER: "Other source",
};

const activityTypeLabels: Record<string, string> = {
  QUOTE_REQUEST_RECEIVED: "Quote request received",
  LEAD_STATUS_CHANGED: "Lead status changed",
  FOLLOW_UP_TASK_STATUS_CHANGED: "Follow-up task updated",
};

type ActivityGroup = {
  key: string;
  label: string;
  items: LeadActivity[];
};

function groupActivitiesByDay(activities: LeadActivity[]): ActivityGroup[] {
  const groups = new Map<string, ActivityGroup>();

  for (const activity of activities) {
    const date = new Date(activity.createdAt);
    const key = dateKeyFormatter.format(date);
    const existingGroup = groups.get(key);

    if (existingGroup) {
      existingGroup.items.push(activity);
      continue;
    }

    groups.set(key, {
      key,
      label: dateLabelFormatter.format(date),
      items: [activity],
    });
  }

  return Array.from(groups.values());
}

function getActivityTitle(type: string): string {
  return (
    activityTypeLabels[type] ??
    type
      .toLowerCase()
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

function ActivityIcon({ type }: { type: string }) {
  if (type === "LEAD_STATUS_CHANGED") {
    return <RefreshCw size={15} />;
  }

  if (type === "FOLLOW_UP_TASK_STATUS_CHANGED") {
    return <CalendarClock size={15} />;
  }

  if (type === "QUOTE_REQUEST_RECEIVED") {
    return <FileText size={15} />;
  }

  return <Clock3 size={15} />;
}

function ActivityTimeline({ activities }: { activities: LeadActivity[] }) {
  const groups = groupActivitiesByDay(activities);

  return (
    <section
      aria-labelledby="activity-heading"
      className="overflow-hidden rounded-xl border border-border bg-surface"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 id="activity-heading" className="text-sm font-semibold text-foreground">
            Activity history
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            A chronological record of changes and customer activity.
          </p>
        </div>
        <span className="rounded-full bg-background px-2.5 py-1 text-xs font-medium tabular-nums text-muted">
          {activities.length} {activities.length === 1 ? "event" : "events"}
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-muted text-muted">
            <Clock3 size={18} />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            No activity recorded
          </p>
          <p className="mt-1 text-xs text-muted">
            Changes and customer interactions will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6 px-5 py-5">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <div className="mb-4 flex items-center gap-3">
                <h3 className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </h3>
                <span className="h-px flex-1 bg-border" />
              </div>

              <ol className="space-y-0">
                {group.items.map((activity, index) => (
                  <li
                    key={activity.id}
                    className="relative flex gap-3 pb-5 last:pb-0"
                  >
                    {index < group.items.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-[15px] top-8 w-px bg-border"
                      />
                    )}

                    <span
                      aria-hidden="true"
                      className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted"
                    >
                      <ActivityIcon type={activity.type} />
                    </span>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                        <h4 className="text-xs font-semibold text-foreground">
                          {getActivityTitle(activity.type)}
                        </h4>
                        <time
                          dateTime={activity.createdAt}
                          className="shrink-0 text-[11px] tabular-nums text-muted-foreground"
                        >
                          {dateTimeFormatter.format(new Date(activity.createdAt))}
                        </time>
                      </div>
                      <p className="mt-1 break-words text-xs leading-5 text-muted">
                        {activity.description}
                      </p>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        {activity.userName ? "By " + activity.userName : "System"}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-5 py-4">
      <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
      <div className="min-w-0 flex-1">
        <dt className="text-[11px] text-muted-foreground">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium text-foreground">
          {children}
        </dd>
      </div>
    </div>
  );
}

async function LeadDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const lead = await getLeadDetails(id);

  if (!lead) {
    notFound();
  }

  const propertyType =
    propertyTypeLabels[lead.propertyType] ?? "Other property type";
  const source = sourceLabels[lead.source] ?? "Other source";
  const monthlyBill = lead.monthlyElectricityBill
    ? currencyFormatter.format(Number(lead.monthlyElectricityBill))
    : "Not provided";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-5">
        <Link
          href="/leads"
          className="inline-flex min-h-9 items-center gap-2 rounded-lg text-xs font-medium text-muted transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft size={15} />
          Back to leads
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-primary">
              LEAD RECORD
            </p>
            <h1 className="mt-2 break-words text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              {lead.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span>{source}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                {lead.id.slice(0, 8).toUpperCase()}
              </span>
              <span aria-hidden="true">·</span>
              <span>Added {dateTimeFormatter.format(new Date(lead.createdAt))}</span>
            </div>
          </div>

          <div className="flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 lg:w-auto">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <CheckCircle2 size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">Sales status</p>
              <p className="mt-1 text-[11px] text-muted">
                Update the current stage of this opportunity.
              </p>
              <LeadStatusControl
                leadId={lead.id}
                currentStatus={lead.status}
              />
            </div>
          </div>
        </div>
      </header>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)]">
        <article className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <UserRound size={16} className="text-muted" />
              <h2 className="text-sm font-semibold text-foreground">
                Customer information
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted">
              Contact details submitted with the quote request.
            </p>
          </div>

          <dl className="divide-y divide-border">
            <DetailRow icon={<Mail size={16} />} label="Email address">
              <a
                href={"mailto:" + lead.email}
                className="transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {lead.email}
              </a>
            </DetailRow>
            <DetailRow icon={<Phone size={16} />} label="Phone number">
              <a
                href={"tel:" + lead.phone}
                className="transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {lead.phone}
              </a>
            </DetailRow>
            <DetailRow icon={<MapPin size={16} />} label="Location">
              {lead.city}, {lead.postcode}
            </DetailRow>
            <DetailRow icon={<Hash size={16} />} label="Lead ID">
              <span className="font-mono text-xs">{lead.id}</span>
            </DetailRow>
          </dl>
        </article>

        <article className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-muted" />
              <h2 className="text-sm font-semibold text-foreground">
                Solar project details
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted">
              Energy and property information from the enquiry.
            </p>
          </div>

          <dl className="divide-y divide-border">
            <DetailRow icon={<FileText size={16} />} label="Property type">
              {propertyType}
            </DetailRow>
            <DetailRow icon={<Zap size={16} />} label="Annual electricity use">
              {numberFormatter.format(lead.annualConsumptionKwh)} kWh
            </DetailRow>
            <DetailRow icon={<CalendarDays size={16} />} label="Monthly electricity bill">
              {monthlyBill}
            </DetailRow>
            <DetailRow icon={<Clock3 size={16} />} label="Last updated">
              {dateTimeFormatter.format(new Date(lead.updatedAt))}
            </DetailRow>
          </dl>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <ActivityTimeline activities={lead.activities} />
        <FollowUpTasks
          leadId={lead.id}
          tasks={lead.followUpTasks}
          now={new Date().toISOString()}
        />
      </section>
    </div>
  );
}

function LeadDetailsLoading() {
  return (
    <div className="space-y-6" aria-label="Loading lead details" aria-busy="true">
      <div className="h-4 w-28 animate-pulse rounded bg-surface-muted" />
      <div className="space-y-2">
        <div className="h-3 w-24 animate-pulse rounded bg-surface-muted" />
        <div className="h-8 w-64 max-w-full animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-surface-muted" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />
        <div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface" />
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface" />
      </div>
    </div>
  );
}

export default function LeadDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<LeadDetailsLoading />}>
        <LeadDetailsContent params={params} />
      </Suspense>
    </AppShell>
  );
}
