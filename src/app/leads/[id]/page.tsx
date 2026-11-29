import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  CalendarDays,
  Hash,
  Mail,
  MapPin,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { FollowUpTasks } from "@/components/leads/follow-up-tasks";
import { demoLeads } from "@/lib/demo-leads";

const statusStyles = {
  New: "bg-primary-soft text-primary",
  Contacted: "bg-surface-muted text-muted",
  Qualified: "bg-success-soft text-success",
  "Proposal sent": "bg-solar-accent-soft text-solar-accent-foreground",
  "Needs info": "bg-warning-soft text-warning",
  Won: "bg-success-soft text-success",
};

async function LeadDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lead = demoLeads.find((item) => item.id === id);

  if (!lead) notFound();

  await connection();
  const now = new Date();

  const timelineEvents = [
    {
      title: "Quote request received",
      description: "Customer submitted a residential solar quote request.",
      time: "09:14",
    },
    {
      title: "Initial review completed",
      description: "The request was checked for completeness.",
      time: "10:02",
    },
    ...(lead.status !== "New"
      ? [{
          title: "First contact recorded",
          description: "The team recorded an initial customer contact.",
          time: "11:35",
        }]
      : []),
    ...(["Qualified", "Proposal sent", "Won"].includes(lead.status)
      ? [{
          title: "Lead qualified",
          description: "The request was marked as a qualified opportunity.",
          time: "14:20",
        }]
      : []),
    ...(["Proposal sent", "Won"].includes(lead.status)
      ? [{
          title: "Proposal sent",
          description: "A solar installation proposal was recorded.",
          time: "15:40",
        }]
      : []),
    ...(lead.status === "Needs info"
      ? [{
          title: "Additional information requested",
          description: "More details are needed before the request can progress.",
          time: "14:20",
        }]
      : []),
    ...(lead.status === "Won"
      ? [{
          title: "Opportunity marked as won",
          description: "The opportunity reached the won stage.",
          time: "16:10",
        }]
      : []),
  ];


  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-7">
        <div>
          <Link
            href="/leads"
            className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft size={15} />
            Back to leads
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-medium text-primary">
                LEAD DETAILS
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
                {lead.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Residential solar quote request
              </p>
            </div>

            <span
              className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[lead.status]}`}
            >
              {lead.status}
            </span>
          </div>
        </div>

        <div
          role="note"
          className="rounded-xl border border-solar-accent/40 bg-solar-accent-soft px-4 py-3 text-xs leading-5 text-solar-accent-foreground"
        >
          <strong className="font-semibold">Demo record.</strong>{" "}
          This is synthetic customer data. It is not connected to a database.
        </div>

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,1fr)]">
          <article className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-sm font-semibold text-foreground">
                Customer information
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Contact and location details
              </p>
            </div>

            <dl className="divide-y divide-border">
              <DetailRow
                icon={<Mail size={17} />}
                label="Email address"
                value={lead.email}
              />
              <DetailRow
                icon={<MapPin size={17} />}
                label="Location"
                value={`${lead.city}, ${lead.postcode}, Germany`}
              />
              <DetailRow
                icon={<Hash size={17} />}
                label="Lead reference"
                value={lead.id}
              />
              <DetailRow
                icon={<CalendarDays size={17} />}
                label="Date added"
                value={lead.createdAt}
              />
            </dl>
          </article>

          <article className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Zap size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Energy usage
                </h2>
                <p className="text-xs text-muted-foreground">
                  Annual electricity consumption
                </p>
              </div>
            </div>

            <p className="mt-7 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
              {lead.consumption}
            </p>
            <p className="mt-2 text-xs text-muted">
              Customer-reported consumption
            </p>
          </article>
        </section>

        <section
          aria-labelledby="activity-heading"
          className="rounded-xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="activity-heading"
                className="text-sm font-semibold text-foreground"
              >
                Activity timeline
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Illustrative activity for this demo record
              </p>
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">
              {timelineEvents.length} events
            </span>
          </div>

          <ol className="mt-6">
            {timelineEvents.map((event, index) => (
              <li
                key={event.title}
                className="relative flex gap-4 pb-6 last:pb-0"
              >
                {index !== timelineEvents.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-[5px] top-3 w-px bg-border"
                  />
                )}

                <span
                  aria-hidden="true"
                  className="relative z-10 mt-1 size-3 shrink-0 rounded-full border-2 border-primary bg-surface"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-sm font-medium text-foreground">
                      {event.title}
                    </h3>
                    <time className="text-[11px] tabular-nums text-muted-foreground">
                      {lead.createdAt} · {event.time}
                    </time>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {event.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <FollowUpTasks
          leadId={lead.id}
          now={now.toISOString()}
        />

<section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Lead status
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Current position in the sales process
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[lead.status]}`}
            >
              {lead.status}
            </span>
            <span className="text-xs text-muted-foreground">
              Status changes will be available when lead management is
              connected to the database.
            </span>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function LeadDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-muted" role="status">
          Loading lead details...
        </div>
      }
    >
      <LeadDetailsContent params={params} />
    </Suspense>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 px-5 py-4">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted-foreground">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium text-foreground">
          {value}
        </dd>
      </div>
    </div>
  );
}
