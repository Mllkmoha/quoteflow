import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { FollowUpsClient } from "@/components/follow-ups/follow-ups-client";
import { getFollowUpsPage } from "@/lib/follow-ups/queries";

async function FollowUpsContent() {
  const data = await getFollowUpsPage();

  return <FollowUpsClient initialTasks={data.tasks} />;
}

export default function FollowUpsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="p-6 text-sm text-muted-foreground">
            Loading follow-ups...
          </div>
        }
      >
        <FollowUpsContent />
      </Suspense>
    </AppShell>
  );
}
