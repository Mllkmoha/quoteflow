"use client";

import { useState } from "react";
import Link from "next/link";
import { demoLeads as leads, type LeadStatus } from "@/lib/demo-leads";
import { Search, SlidersHorizontal, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

const statuses: Array<"All" | LeadStatus> = [
  "All",
  "New",
  "Contacted",
  "Qualified",
  "Proposal sent",
  "Needs info",
  "Won",
];

const statusStyles: Record<LeadStatus, string> = {
  New: "bg-primary-soft text-primary",
  Contacted: "bg-surface-muted text-muted",
  Qualified: "bg-success-soft text-success",
  "Proposal sent": "bg-solar-accent-soft text-solar-accent-foreground",
  "Needs info": "bg-warning-soft text-warning",
  Won: "bg-success-soft text-success",
};

export default function LeadsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | LeadStatus>("All");

  const filteredLeads = leads.filter((lead) => {
    const searchTerm = search.trim().toLowerCase();

    const matchesSearch =
      !searchTerm ||
      lead.name.toLowerCase().includes(searchTerm) ||
      lead.email.toLowerCase().includes(searchTerm) ||
      lead.city.toLowerCase().includes(searchTerm) ||
      lead.id.toLowerCase().includes(searchTerm);

    const matchesStatus =
      statusFilter === "All" || lead.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const newCount = leads.filter((lead) => lead.status === "New").length;
  const qualifiedCount = leads.filter(
    (lead) => lead.status === "Qualified",
  ).length;
  const needsInfoCount = leads.filter(
    (lead) => lead.status === "Needs info",
  ).length;

  return (
    <AppShell>
      <div className="space-y-7">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-primary">
              WORKSPACE
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              Leads
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Manage residential solar quote requests and track their progress.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-muted">
            <Users size={15} />
            Demo records
          </span>
        </section>

        <div
          role="note"
          className="rounded-xl border border-solar-accent/40 bg-solar-accent-soft px-4 py-3 text-xs leading-5 text-solar-accent-foreground"
        >
          <strong className="font-semibold">Demo workspace.</strong>{" "}
          These customer records are synthetic examples. Changes are not
          connected to a database.
        </div>

        <section aria-label="Lead summary">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard label="Total leads" value={leads.length} />
            <SummaryCard label="New requests" value={newCount} />
            <SummaryCard label="Qualified" value={qualifiedCount} />
            <SummaryCard label="Needs information" value={needsInfoCount} />
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex flex-col gap-4 border-b border-border p-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                All leads
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Search and filter your incoming quote requests.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search leads</span>
                <Search
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, city or ID..."
                  className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <label className="relative sm:w-52">
                <span className="sr-only">Filter by status</span>
                <SlidersHorizontal
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as "All" | LeadStatus)
                  }
                  className="h-10 w-full appearance-none rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status === "All" ? "All statuses" : status}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between px-5 py-3">
            <p className="text-xs text-muted">
              Showing{" "}
              <span className="font-semibold tabular-nums text-foreground">
                {filteredLeads.length}
              </span>{" "}
              of {leads.length} leads
            </p>

            {(search || statusFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("All");
                }}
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
                  {[
                    "Lead",
                    "Location",
                    "Energy usage",
                    "Status",
                    "Date added",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredLeads.map((lead) => (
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
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {lead.id}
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
                      {lead.consumption}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[lead.status]}`}
                      >
                        {lead.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-muted">
                      {lead.createdAt}
                    </td>
                  </tr>
                ))}

                {filteredLeads.length === 0 && (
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

          <div className="border-t border-border px-5 py-3">
            <p className="text-[11px] text-muted-foreground">
              Illustrative records only · No real customer data
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
        {value.toString().padStart(2, "0")}
      </p>
    </article>
  );
}
