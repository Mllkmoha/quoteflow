import { Skeleton } from "@/components/ui/skeleton";

function SidebarNavigationSkeleton() {
  return (
    <aside
      aria-hidden="true"
      className="hidden h-dvh w-[var(--sidebar-width,17rem)] shrink-0 flex-col border-r border-border bg-surface p-4 lg:flex"
    >
      <div className="flex h-12 items-center gap-3 px-1">
        <Skeleton className="size-9 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-2 w-20" />
        </div>
      </div>

      <div className="mt-7 rounded-xl border border-border p-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-24" />
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <Skeleton className="ml-3 h-2.5 w-20" />
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex h-10 items-center gap-3 rounded-lg px-3">
            <Skeleton className="size-[18px] rounded" />
            <Skeleton className="h-3 w-24" />
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-3">
        <Skeleton className="ml-3 h-2.5 w-20" />
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="flex h-10 items-center gap-3 rounded-lg px-3">
            <Skeleton className="size-[18px] rounded" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="mt-auto border-t border-border pt-4">
        <div className="flex items-center gap-3 rounded-xl bg-surface-muted p-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-2.5 w-24" />
          </div>
        </div>
      </div>
    </aside>
  );
}

export function WorkspaceLoading() {
  return (
    <div
      role="status"
      aria-label="Loading workspace"
      aria-busy="true"
      className="flex min-h-dvh bg-background text-foreground"
    >
      <span className="sr-only">Loading workspace...</span>
      <SidebarNavigationSkeleton />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-lg lg:hidden" />
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="h-7 w-24 rounded-full" />
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="space-y-3">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-8 w-48 max-w-[70%]" />
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="space-y-4 rounded-xl border border-border bg-surface p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-2.5 w-32" />
              </div>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <Skeleton className="h-64 rounded-xl border border-border" />
            <Skeleton className="h-64 rounded-xl border border-border" />
          </div>
          <Skeleton className="h-56 rounded-xl border border-border" />
        </main>
      </div>
    </div>
  );
}

export function FollowUpsLoading() {
  return (
    <div
      role="status"
      aria-label="Loading follow-up tasks"
      aria-busy="true"
      className="mx-auto max-w-6xl space-y-7"
    >
      <span className="sr-only">Loading follow-up tasks...</span>
      <header className="space-y-3">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-4 rounded-xl border border-border bg-surface p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-2.5 w-32" />
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-surface" aria-hidden="true">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-56 rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
          </div>
        </div>
        <div className="space-y-0 divide-y divide-border">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="grid gap-4 p-4 md:grid-cols-[1.4fr_1fr_0.8fr_0.7fr] md:items-center">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-44 max-w-full" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-2.5 w-16" />
              </div>
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
