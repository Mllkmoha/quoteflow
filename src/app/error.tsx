"use client";

import { useEffect } from "react";
import { ErrorRecovery } from "@/components/errors/error-recovery";

// Follows the Next.js 16.4.6 app/error.tsx convention: a Client Component
// receives the thrown error and the framework-provided retry() recovery API.
export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    // Keep diagnostic details in the browser console, not in the user-facing UI.
    console.error("QuoteFlow route error:", error);
  }, [error]);

  return <ErrorRecovery retry={retry} />;
}
