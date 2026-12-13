import {
  Activity,
  CheckCircle2,
  ClipboardList,
  FileText,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";

type LeadActivity = {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  userName: string | null;
};

type LeadActivityTimelineProps = {
  activities: LeadActivity[];
};

const ACTIVITY_PRESENTATION: Record<
  string,
  { label: string; icon: LucideIcon }
> = {
  QUOTE_REQUEST_RECEIVED: {
    label: "Quote request received",
    icon: FileText,
  },
  LEAD_STATUS_CHANGED: {
    label: "Lead status changed",
    icon: RefreshCw,
  },
  FOLLOW_UP_TASK_STATUS_CHANGED: {
    label: "Follow-up task updated",
    icon: CheckCircle2,
  },
  LEAD_NOTE_ADDED: {
    label: "Note added",
    icon: ClipboardList,
  },
};

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Berlin",
});

function getActivityPresentation(type: string) {
  const known = ACTIVITY_PRESENTATION[type];

  if (known) {
    return known;
  }

  const label = type
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    label: label || "Activity",
    icon: Activity,
  };
}

export function LeadActivityTimeline({
  activities,
}: LeadActivityTimelineProps) {
  return (
    <section
      aria-labelledby="lead-activity-heading"
      className="overflow-hidden rounded-xl border border-border bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2
            id="lead-activity-heading"
            className="text-sm font-semibold text-foreground"
          >
            Activity timeline
          </h2>
          <p className="mt-1 text-xs text-muted">
            A chronological record of actions taken on this lead.
          </p>
        </div>
        <span className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium tabular-nums text-muted">
          {activities.length} {activities.length === 1 ? "event" : "events"}
        </span>
      </div>

      {activities.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-background text-muted">
            <Activity size={18} aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            No activity recorded yet
          </p>
          <p className="mt-1 text-xs text-muted">
            Changes and customer interactions will appear here.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-border">
          {activities.map((activity) => {
            const presentation = getActivityPresentation(activity.type);
            const Icon = presentation.icon;

            return (
              <li key={activity.id} className="flex gap-3 px-5 py-4 sm:gap-4">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted">
                  <Icon size={15} aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start sm:gap-4">
                    <div className="min-w-0">
                      <h3 className="break-words text-xs font-semibold text-foreground">
                        {presentation.label}
                      </h3>
                      <p className="mt-1 text-[11px] text-muted">
                        {activity.userName ?? "System"}
                      </p>
                    </div>
                    <time
                      dateTime={activity.createdAt}
                      className="shrink-0 text-[11px] tabular-nums text-muted"
                    >
                      {DATE_TIME_FORMATTER.format(new Date(activity.createdAt))}
                    </time>
                  </div>

                  <p className="mt-2 break-words text-xs leading-5 text-muted">
                    {activity.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
