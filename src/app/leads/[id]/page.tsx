import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  FileText,
  Hash,
  House,
  Mail,
  MapPin,
  Phone,
  Sun,
  Zap,
} from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { LeadActivityTimeline } from "@/components/leads/lead-activity-timeline";
import { LeadStatusControl } from "@/components/leads/lead-status-control";
import { FollowUpTasks } from "@/components/leads/follow-up-tasks";
import { getLeadDetails } from "@/lib/leads/queries";

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  DETACHED_HOUSE: "Detached house",
  SEMI_DETACHED_HOUSE: "Semi-detached house",
  TERRACED_HOUSE: "Terraced house",
  APARTMENT: "Apartment",
  OTHER: "Other",
};

const SOURCE_LABELS: Record<string, string> = {
  WEBSITE: "Website",
  REFERRAL: "Referral",
  MANUAL: "Added manually",
  OTHER: "Other",
};

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Berlin",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Berlin",
});

const CONSUMPTION_FORMATTER = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 0,
});

const CURRENCY_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

async function LeadDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lead = await getLeadDetails(id);

  if (!lead) {
    notFound();
  }

  const monthlyBill =
    lead.monthlyElectricityBill === null
      ? null
      : Number(lead.monthlyElectricityBill);

  const normalizedPhone = lead.phone.replace(/[^\d+]/g, "");

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="space-y-5">
        <Link
          href="/leads"
          className="inline-flex min-h-9 items-center gap-2 rounded-md text-xs font-medium text-muted transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft size={15} aria-hidden="true" />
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
            <p className="mt-2 text-sm text-muted">
              Residential solar enquiry · Added {DATE_FORMATTER.format(new Date(lead.createdAt))}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
                <Hash size={12} aria-hidden="true" />
                {lead.id.slice(0, 8).toUpperCase()}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
                <FileText size={12} aria-hidden="true" />
                {SOURCE_LABELS[lead.source] ?? "Other"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={"mailto:" + lead.email}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Mail size={15} aria-hidden="true" />
              Email customer
            </a>
            <a
              href={"tel:" + normalizedPhone}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Phone size={15} aria-hidden="true" />
              Call customer
            </a>
          </div>
        </div>
      </header>

      <section
        aria-label="Lead overview"
        className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]"
      >
        <article className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              Customer information
            </h2>
            <p className="mt-1 text-xs text-muted">
              Contact details and property information submitted with this enquiry.
            </p>
          </div>

          <dl className="grid gap-x-6 sm:grid-cols-2">
            <DetailRow
              icon={<Mail size={16} />}
              label="Email address"
              value={lead.email}
            />
            <DetailRow
              icon={<Phone size={16} />}
              label="Phone number"
              value={lead.phone}
            />
            <DetailRow
              icon={<MapPin size={16} />}
              label="Location"
              value={[lead.city, lead.postcode].filter(Boolean).join(", ")}
            />
            <DetailRow
              icon={<House size={16} />}
              label="Property type"
              value={PROPERTY_TYPE_LABELS[lead.propertyType] ?? "Other"}
            />
            <DetailRow
              icon={<CalendarDays size={16} />}
              label="Submitted"
              value={DATE_TIME_FORMATTER.format(new Date(lead.createdAt))}
            />
            <DetailRow
              icon={<ClipboardList size={16} />}
              label="Last updated"
              value={DATE_TIME_FORMATTER.format(new Date(lead.updatedAt))}
            />
          </dl>
        </article>

        <div className="space-y-5">
          <article className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Sun size={19} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Energy profile
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Customer-reported usage
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-[11px] font-medium text-muted">
                Annual electricity consumption
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {CONSUMPTION_FORMATTER.format(lead.annualConsumptionKwh)}
                <span className="ml-1.5 text-sm font-medium text-muted">
                  kWh
                </span>
              </p>
            </div>

            {monthlyBill !== null && Number.isFinite(monthlyBill) && (
              <div className="mt-5 border-t border-border pt-4">
                <p className="text-[11px] font-medium text-muted">
                  Monthly electricity bill
                </p>
                <p className="mt-1 text-lg font-semibold text-foreground tabular-nums">
                  {CURRENCY_FORMATTER.format(monthlyBill)}
                  <span className="ml-1 text-xs font-normal text-muted">
                    / month
                  </span>
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center gap-2 rounded-lg bg-background px-3 py-2.5 text-xs text-muted">
              <Zap size={14} className="shrink-0 text-primary" aria-hidden="true" />
              Values are based on information provided by the customer.
            </div>
          </article>

          <article className="rounded-xl border border-border bg-surface p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-primary">
              SALES PIPELINE
            </p>
            <h2 className="mt-2 text-sm font-semibold text-foreground">
              Lead status
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Update the current stage. Every successful change is recorded in the activity timeline.
            </p>
            <LeadStatusControl
              leadId={lead.id}
              currentStatus={lead.status}
            />
          </article>
        </div>
      </section>

      <LeadActivityTimeline activities={lead.activities} />

      <FollowUpTasks
        leadId={lead.id}
        tasks={lead.followUpTasks}
      />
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

function LeadDetailsLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6"
      aria-busy="true"
      aria-label="Loading lead details"
    >
      <div className="h-4 w-28 animate-pulse rounded bg-surface-muted" />
      <div className="space-y-2">
        <div className="h-8 w-64 max-w-full animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-surface-muted" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.5fr_0.85fr]">
        <div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />
        <div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 px-5 py-4">
      <span className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium text-foreground">
          {value || "Not provided"}
        </dd>
      </div>
    </div>
  );
}
