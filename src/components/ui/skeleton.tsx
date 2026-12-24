import type { ComponentProps } from "react";

type SkeletonProps = ComponentProps<"div">;

/**
 * QuoteFlow adaptation of shadcn/ui's Skeleton primitive.
 * Source: shadcn-ui/ui, MIT license. See THIRD_PARTY_LICENSES.
 */
export function Skeleton({ className = "", ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={`animate-pulse motion-reduce:animate-none rounded-md bg-surface-muted ${className}`}
      {...props}
    />
  );
}
