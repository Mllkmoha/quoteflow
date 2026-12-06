"use client";

import { leadStatusStyles } from "@/lib/leads/status-styles";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Users } from "lucide-react";
import { useState, useTransition } from "react";
import type { LeadListItem, LeadStatus } from "@/lib/leads/queries";

type Props = {
  leads: LeadListItem[];
  counts: Record<LeadStatus, number>;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string;
    status: LeadStatus | "ALL";
  };
};

const statuses: Array<"ALL" | LeadStatus> = [
  "ALL",
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL_SENT",
  "WON",
  "LOST",
];

const statusLabels: Record<"ALL" | LeadStatus, string> = {
  ALL: "All statuses",
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal sent",
  WON: "Won",
  LOST: "Lost",
};



const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Berlin",
});

const numberFormatter = new Intl.NumberFormat("en-GB");

export function LeadsClient({
  leads,
  counts,
  pagination,
  filters,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function updateFilters(next: {
    search?: string;
    status?: LeadStatus | "ALL";
    page?: number;
  }) {
    const params = new URLSearchParams(searchParams.toString());

    if (next.search !== undefined) {
      const value = next.search.trim();
      if (value) params.set("q", value);
      else params.delete("q");
      params.delete("page");
    }

    if (next.status !== undefined) {
      if (next.status === "ALL") params.delete("status");
      else params.set("status", next.status);
      params.delete("page");
    }

    if (next.page !== undefined) {
      if (next.page <= 1) params.delete("page");
      else params.set("page", String(next.page));
    }

    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  function clearFilters() {
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  const totalLeads = Object.values(counts).reduce(
    (total, count) => total + count,
    0,
  );

  const summary = [
    { label: "Total leads", value: totalLeads },
    { label: "New requests", value: counts.NEW },
    { label: "Qualified", value: counts.QUALIFIED },
    { label: "Lost leads", value: counts.LOST },
  ];

  const firstResult =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const lastResult = Math.min(
    pagination.page * pagination.pageSize,
    pagination.total,
  );

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-primary">WORKSPACE</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
            Leads
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Manage residential solar quote requests and track their progress.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-muted">
          <Users size={15} />
          Live database
        </span>
      </section>

      <section aria-label="Lead summary">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {summary.map((item) => (
            <SummaryCard
              key={item.label}
              label={item.label}
              value={item.value}
            />
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-col gap-4 border-b border-border p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">All leads</h2>
            <p className="mt-1 text-xs text-muted">
              Search and filter incoming quote requests.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <LeadSearchForm
              key={searchParams.toString()}
              initialValue={filters.search}
              onSearch={(search) => updateFilters({ search })}
            />

            <label className="relative sm:w-52">
              <span className="sr-only">Filter by status</span>
              <SlidersHorizontal
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <select
                value={filters.status}
                onChange={(event) =>
                  updateFilters({
                    status: event.target.value as LeadStatus | "ALL",
                  })
                }
                className="h-10 w-full appearance-none rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <p className="text-xs text-muted">
            Showing{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {firstResult}–{lastResult}
            </span>{" "}
            of {pagination.total} leads
          </p>

          {(filters.search || filters.status !== "ALL") && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-y border-border bg-background">
                {["Lead", "Location", "Energy usage", "Status", "Date added"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {leads.map((lead) => (
                <tr
                  key={lead.id}
                  className="transition-colors hover:bg-background"
                >
                  <td className="px-5 py-4">
                    <Link
                      href={`/leads/${lead.id}`}
                      className="text-xs font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {lead.name}
                    </Link>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {lead.email}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {lead.id.slice(0, 8).toUpperCase()}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p className="text-xs font-medium text-foreground">
                      {lead.city}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {lead.postcode}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-xs tabular-nums text-muted">
                    {numberFormatter.format(lead.annualConsumptionKwh)} kWh
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${leadStatusStyles[lead.status]}`}
                    >
                      {statusLabels[lead.status]}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-xs text-muted">
                    {dateFormatter.format(new Date(lead.createdAt))}
                  </td>
                </tr>
              ))}

              {leads.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface-muted text-muted">
                      <Search size={18} />
                    </div>
                    <p className="mt-3 text-sm font-medium text-foreground">
                      No leads found
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Try another search term or clear your filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-muted-foreground">
            {pagination.totalPages > 1
              ? `Page ${pagination.page} of ${pagination.totalPages}`
              : "All matching records"}
          </p>

          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1 || isPending}
                onClick={() => updateFilters({ page: pagination.page - 1 })}
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={
                  pagination.page >= pagination.totalPages || isPending
                }
                onClick={() => updateFilters({ page: pagination.page + 1 })}
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function LeadSearchForm({
  initialValue,
  onSearch,
}: {
  initialValue: string;
  onSearch: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <form
      className="relative min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value);
      }}
    >
      <label className="relative block">
        <span className="sr-only">Search leads</span>
        <Search
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search name, email, city or ID..."
          className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </label>
    </form>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
        {value.toLocaleString("en-GB").padStart(2, "0")}
      </p>
    </article>
  );
}
