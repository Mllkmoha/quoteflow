"use client";

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  LayoutDashboard,
  Menu,
  Settings,
  Sun,
  Users,
  Workflow,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type AppShellProps = {
  children: ReactNode;
};

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
};

type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", href: "/", icon: LayoutDashboard },
      { label: "Leads", href: "/leads", icon: Users },
      { label: "Follow-ups", href: "/follow-ups", icon: CalendarClock },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { label: "Automation Center", icon: Workflow },
      { label: "Analytics", icon: BarChart3 },
    ],
  },
];

function isNavigationItemActive(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";

  return pathname === href || pathname.startsWith(`${href}/`);
}

function getPageTitle(pathname: string) {
  if (pathname === "/") return "Overview";
  if (pathname === "/leads") return "Leads";
  if (pathname.startsWith("/leads/")) return "Lead details";
  if (pathname === "/follow-ups") return "Follow-ups";

  const lastSegment = pathname.split("/").filter(Boolean).at(-1);
  return lastSegment?.replace(/-/g, " ") ?? "Workspace";
}

function Sidebar({
  onNavigate,
  mobile = false,
}: {
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-[var(--sidebar-width)] max-w-[85vw] flex-col border-r border-border bg-surface">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="QuoteFlow home"
          className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
            <Sun size={21} strokeWidth={2} />
          </span>

          <span className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-foreground">
              QuoteFlow
            </span>
            <span className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground">
              SOLAR OPERATIONS
            </span>
          </span>
        </Link>

        {mobile && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div className="px-4 pb-5 pt-5">
        <div className="flex items-center gap-3 rounded-xl border border-border p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-sm font-semibold text-primary">
            Q
          </span>

          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-foreground">
              Demo workspace
            </span>
            <span className="block text-xs text-muted-foreground">
              Solar installation
            </span>
          </span>
        </div>
      </div>

      <nav aria-label="Main navigation" className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3">
        {NAVIGATION_GROUPS.map((group) => (
          <section key={group.label}>
            <h2 className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground">
              {group.label}
            </h2>

            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = isNavigationItemActive(pathname, item.href);

                return (
                  <li key={item.label}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isActive
                            ? "bg-primary-soft font-semibold text-primary"
                            : "text-muted hover:bg-surface-muted hover:text-foreground"
                        }`}
                      >
                        <Icon size={18} strokeWidth={1.8} />
                        <span>{item.label}</span>
                      </Link>
                    ) : (
                      <div
                        aria-disabled="true"
                        title="This section will be enabled when its page is built."
                        className="flex min-h-[44px] cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-muted-foreground"
                      >
                        <Icon size={18} strokeWidth={1.8} />
                        <span>{item.label}</span>
                        <span className="ml-auto rounded-md bg-surface-muted px-1.5 py-0.5 text-[9px] font-medium">
                          Soon
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="mt-auto border-t border-border p-3">
        <div
          aria-disabled="true"
          title="Settings will be available in a later build step."
          className="mb-2 flex min-h-[44px] cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-muted-foreground"
        >
          <Settings size={18} strokeWidth={1.8} />
          <span>Settings</span>
          <span className="ml-auto text-[9px]">Soon</span>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-surface-muted p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-primary ring-1 ring-border">
            D
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-foreground">
              Demo account
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Local environment
            </span>
          </span>

          <span
            aria-label="Local development"
            className="size-2 rounded-full bg-success"
          />
        </div>
      </div>
    </aside>
  );
}

function AppShellContent({ children }: AppShellProps) {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (mobileNavigationOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileNavigationOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileNavigationOpen]);

  const pageTitle = getPageTitle(pathname);

  function closeMobileNavigation() {
    setMobileNavigationOpen(false);
  }

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <div className="sticky top-0 hidden h-dvh shrink-0 lg:block">
        <Sidebar />
      </div>

      <dialog
        ref={dialogRef}
        id="mobile-navigation"
        aria-label="Mobile navigation"
        onClose={closeMobileNavigation}
        onCancel={(event) => {
          event.preventDefault();
          closeMobileNavigation();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeMobileNavigation();
          }
        }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-64 max-w-[85vw] border-0 bg-transparent p-0 text-foreground shadow-2xl backdrop:bg-slate-950/35"
      >
        <Sidebar mobile onNavigate={closeMobileNavigation} />
      </dialog>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavigationOpen(true)}
              aria-label="Open navigation"
              aria-controls="mobile-navigation"
              aria-haspopup="dialog"
              aria-expanded={mobileNavigationOpen}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
            >
              <Menu size={20} />
            </button>

            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-2 text-sm">
                <li className="hidden text-muted-foreground sm:list-item">
                  Workspace
                </li>
                <li aria-hidden="true" className="hidden text-muted-foreground sm:list-item">
                  /
                </li>
                <li aria-current="page" className="font-medium capitalize text-foreground">
                  {pageTitle}
                </li>
              </ol>
            </nav>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-medium text-muted">
            <span className="size-1.5 rounded-full bg-success" />
            Local demo
          </span>
        </header>

        <main className="mx-auto min-h-0 w-full max-w-[1600px] flex-1 px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted"
          role="status"
        >
          Loading workspace...
        </div>
      }
    >
      <AppShellContent>{children}</AppShellContent>
    </Suspense>
  );
}
