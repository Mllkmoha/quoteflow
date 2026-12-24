"use client";

import { memo } from "react";
import type {
  AutomationExecutionStatus,
  EmailDeliveryStatus,
  OutboxEventStatus,
} from "@prisma/client";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock3,
  Loader2,
  Send,
  Timer,
} from "lucide-react";

type AutomationStatus =
  | OutboxEventStatus
  | AutomationExecutionStatus
  | EmailDeliveryStatus;

type StatusPresentation = {
  label: string;
  icon: typeof Clock3;
  className: string;
  animated?: boolean;
};

// Adapted from Activepieces' StatusBadge presentation pattern.
// Source: https://github.com/activepieces/activepieces/blob/main/packages/web/src/components/custom/status-badge.tsx
const STATUS_PRESENTATION: Record<AutomationStatus, StatusPresentation> = {
  PENDING: {
    label: "Pending",
    icon: Clock3,
    className: "bg-primary-soft text-primary",
  },
  DISPATCHING: {
    label: "Dispatching",
    icon: Loader2,
    className: "bg-solar-accent-soft text-solar-accent-foreground",
    animated: true,
  },
  AWAITING_CALLBACK: {
    label: "Awaiting callback",
    icon: Timer,
    className: "bg-warning-soft text-warning",
  },
  STARTED: {
    label: "Running",
    icon: Loader2,
    className: "bg-solar-accent-soft text-solar-accent-foreground",
    animated: true,
  },
  SUCCEEDED: {
    label: "Succeeded",
    icon: CheckCircle2,
    className: "bg-success-soft text-success",
  },
  FAILED: {
    label: "Failed",
    icon: AlertCircle,
    className: "bg-danger-soft text-danger",
  },
  SENT: {
    label: "Sent",
    icon: Send,
    className: "bg-primary-soft text-primary",
  },
  DELIVERED: {
    label: "Delivered",
    icon: CheckCircle2,
    className: "bg-success-soft text-success",
  },
  BOUNCED: {
    label: "Bounced",
    icon: AlertCircle,
    className: "bg-danger-soft text-danger",
  },
  SUPPRESSED: {
    label: "Suppressed",
    icon: Ban,
    className: "bg-background text-muted",
  },
};

type AutomationStatusBadgeProps = {
  status: AutomationStatus;
  className?: string;
};

export const AutomationStatusBadge = memo(
  function AutomationStatusBadge({
    status,
    className,
  }: AutomationStatusBadgeProps) {
    const presentation = STATUS_PRESENTATION[status];
    const Icon = presentation.icon;

    return (
      <span
        data-slot="status-badge"
        data-status={status.toLowerCase().replaceAll("_", "-")}
        className={[
          "inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1.5",
          "overflow-hidden rounded-md border border-border px-2",
          "text-[11px] font-semibold whitespace-nowrap",
          presentation.className,
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Icon
          size={13}
          strokeWidth={2}
          aria-hidden="true"
          className={presentation.animated ? "animate-spin" : undefined}
        />
        <span>{presentation.label}</span>
      </span>
    );
  },
);

AutomationStatusBadge.displayName = "AutomationStatusBadge";
