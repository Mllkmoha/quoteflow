import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { AutomationCenterClient } from "@/components/automation/automation-center-client";
import { getAutomationPage } from "@/lib/automation/queries";

type AutomationSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

function singleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function AutomationCenterContent({
  searchParams,
}: {
  searchParams: AutomationSearchParams;
}) {
  const params = await searchParams;

  const data = await getAutomationPage({
    search: singleParam(params.q),
    statusFilter: singleParam(params.status),
    eventTypeFilter: singleParam(params.eventType),
    emailStatusFilter: singleParam(params.emailStatus),
    includeDeleted: singleParam(params.includeDeleted),
    sortDirection: singleParam(params.dir),
    page: singleParam(params.page),
    pageSize: singleParam(params.pageSize),
  });

  return <AutomationCenterClient key={data.search} data={data} />;
}

function AutomationCenterLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1440px] space-y-6"
      aria-label="Loading automation center"
      aria-busy="true"
    >
      <div className="border-b border-border pb-5">
        <div className="h-3 w-36 animate-pulse rounded bg-primary/10" />
        <div className="mt-4 h-9 w-64 animate-pulse rounded bg-primary/10" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-primary/10" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-xl border border-border bg-surface"
          />
        ))}
      </div>

      <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-surface" />
    </div>
  );
}

export default function AutomationCenterPage({
  searchParams,
}: {
  searchParams: AutomationSearchParams;
}) {
  return (
    <AppShell>
      <Suspense fallback={<AutomationCenterLoading />}>
        <AutomationCenterContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
