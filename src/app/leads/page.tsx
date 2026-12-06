import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LeadsClient } from "@/components/leads/leads-client";
import { getLeadsPage } from "@/lib/leads/queries";

type SearchParams = {
  q?: string | string[];
  status?: string | string[];
  page?: string | string[];
};

function getSingleValue(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<LeadsLoading />}>
        <LeadsContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}

async function LeadsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const search = getSingleValue(params.q);
  const status = getSingleValue(params.status);
  const pageValue = getSingleValue(params.page);

  const result = await getLeadsPage({
    search,
    status,
    page: pageValue ? Number(pageValue) : 1,
  });

  return (
    <LeadsClient
      leads={result.leads}
      counts={result.counts}
      pagination={result.pagination}
      filters={result.filters}
    />
  );
}

function LeadsLoading() {
  return (
    <div className="space-y-7" aria-label="Loading leads" aria-busy="true">
      <div className="space-y-2">
        <div className="h-3 w-20 animate-pulse rounded bg-surface-muted" />
        <div className="h-8 w-36 animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-surface-muted" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-xl border border-border bg-surface"
          />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />
    </div>
  );
}
