"use client";

import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";

/** QuoteFlow presentation for the official Next.js error-boundary retry API. */
export function ErrorRecovery({ retry }: { retry: () => void }) {
  return (
    <main
      role="alert"
      className="flex min-h-screen items-center justify-center bg-background px-5 py-12"
    >
      <section className="w-full max-w-lg rounded-3xl border border-border bg-surface p-7 text-center shadow-[0_16px_48px_rgba(23,43,42,0.07)] sm:p-10">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle size={26} strokeWidth={1.8} aria-hidden="true" />
        </span>

        <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.17em] text-danger">
          Unexpected error
        </p>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
          Something went wrong
        </h1>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
          QuoteFlow couldn’t load this page. Try again, or return to your
          workspace.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>

          <a
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to overview
          </a>
        </div>

        <p className="mt-7 text-[10px] text-muted-foreground">
          QuoteFlow · Solar operations
        </p>
      </section>
    </main>
  );
}
