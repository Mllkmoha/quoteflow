import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  House,
  Sun,
  Zap,
} from "lucide-react";
import { QuoteRequestForm } from "@/components/quote/quote-request-form";

export const metadata: Metadata = {
  title: "Request a Solar Quote",
  description:
    "Share your property details and electricity usage to start your residential solar enquiry.",
};

const nextSteps = [
  {
    number: "01",
    title: "Share your details",
    description: "Tell us about your home and typical electricity usage.",
    icon: ClipboardCheck,
  },
  {
    number: "02",
    title: "Your enquiry is reviewed",
    description: "Your information is organised for the solar team.",
    icon: House,
  },
  {
    number: "03",
    title: "Discuss the next steps",
    description: "Your enquiry can be used to guide a follow-up conversation.",
    icon: CheckCircle2,
  },
];

export default function QuotePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/95">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/quote"
            aria-label="QuoteFlow home"
            className="inline-flex items-center gap-2.5"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <Sun size={19} strokeWidth={2} />
            </span>
            <span className="text-[17px] font-bold tracking-tight text-foreground">
              Quote<span className="text-primary">Flow</span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden text-xs text-muted sm:inline">
              Residential solar enquiries
            </span>
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
            >
              Installer login
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 pb-16 pt-9 sm:px-8 sm:pt-14 lg:pb-24 lg:pt-16">
        <div className="mb-8 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-solar-accent" />
          Residential solar
          <span className="text-border">/</span>
          Request a quote
        </div>

        <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-14 xl:gap-20">
          <section className="lg:sticky lg:top-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Start with the essentials
            </p>

            <h1 className="mt-4 max-w-xl text-[36px] font-semibold leading-[1.12] tracking-[-0.045em] text-foreground sm:text-[46px] lg:text-[52px]">
              A clearer first step towards{" "}
              <span className="text-primary">solar for your home.</span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-muted sm:text-[15px]">
              Every home has different energy needs. Share a few details about
              your property and electricity usage to start your solar enquiry.
            </p>

            <div className="mt-8 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-[11px] font-medium text-muted">
                <House size={14} className="text-primary" />
                Residential properties
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-[11px] font-medium text-muted">
                <Zap size={14} className="text-solar-accent" />
                Energy usage details
              </span>
            </div>

            <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-primary">
                    The process
                  </p>
                  <h2 className="mt-1 text-sm font-semibold text-foreground">
                    What happens next
                  </h2>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <ArrowRight size={17} />
                </span>
              </div>

              <ol className="divide-y divide-border px-5">
                {nextSteps.map((step) => {
                  const Icon = step.icon;

                  return (
                    <li
                      key={step.number}
                      className="flex gap-3.5 py-4"
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
                        <Icon size={17} strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-semibold tracking-wider text-muted-foreground">
                            {step.number}
                          </span>
                          <h3 className="text-xs font-semibold text-foreground">
                            {step.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-[11px] leading-5 text-muted">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mt-5 flex items-start gap-2.5 px-1">
              <CheckCircle2
                size={16}
                className="mt-0.5 shrink-0 text-success"
              />
              <p className="text-[11px] leading-5 text-muted">
                No account is needed to send an enquiry. You can complete the
                form directly on this page.
              </p>
            </div>
          </section>

          <div className="min-w-0">
            <QuoteRequestForm />
          </div>
        </div>

        <footer className="mt-14 flex flex-col gap-3 border-t border-border pt-6 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>QuoteFlow · Residential solar enquiry</p>
          <Link
            href="/login"
            className="inline-flex w-fit items-center gap-1 transition hover:text-primary"
          >
            Installer workspace
            <ArrowUpRight size={12} />
          </Link>
        </footer>
      </main>
    </div>
  );
}
