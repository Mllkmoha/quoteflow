"use client";

import { QuoteFlowMark } from "@/components/brand/quote-flow-mark";
import { ToastProvider } from "@/components/providers/toast-provider";

import { WorkspaceLoading } from "@/components/layout/loading-skeletons";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  CalendarClock,
  ChevronsUpDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  Workflow,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type AccountInfo = {
  name: string;
  email: string;
};

type WorkspaceInfo = {
  name: string;
  detail: string;
  isConfigured: boolean;
};

type AppShellClientProps = {
  children: ReactNode;
  user: AccountInfo;
  workspace: WorkspaceInfo;
  signOutAction: () => Promise<void>;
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
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { label: "Leads", href: "/leads", icon: Users },
      { label: "Follow-ups", href: "/follow-ups", icon: CalendarClock },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { label: "Automation Center", href: "/automation", icon: Workflow },
      { label: "Analytics", icon: BarChart3 },
    ],
  },
];

const SIDEBAR_COOKIE = "quoteflow_sidebar_collapsed";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

// Preserve the current desktop sidebar state when AppShell remounts on route changes.
let sidebarCollapsedSnapshot = false;

function isNavigationItemActive(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/dashboard") return pathname === "/dashboard";

  return pathname === href || pathname.startsWith(`${href}/`);
}

function getPageTitle(pathname: string) {
  if (pathname === "/dashboard") return "Overview";
  if (pathname === "/leads") return "Leads";
  if (pathname.startsWith("/leads/")) return "Lead details";
  if (pathname === "/follow-ups") return "Follow-ups";
  if (pathname === "/automation") return "Automation Center";

  const lastSegment = pathname.split("/").filter(Boolean).at(-1);
  return lastSegment?.replace(/-/g, " ") ?? "Workspace";
}

function getAccountInitials(name: string, email: string) {
  const source = name.trim() || email.split("@")[0] || "A";
  const words = source.split(/\s+/).filter(Boolean);

  if (words.length > 1) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function Sidebar({
  onNavigate,
  mobile = false,
  collapsed = false,
  user,
  workspace,
  signOutAction,
}: {
  onNavigate?: () => void;
  mobile?: boolean;
  collapsed?: boolean;
  user: AccountInfo;
  workspace: WorkspaceInfo;
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();

  return (
    <aside
      data-sidebar="sidebar"
      data-state={collapsed && !mobile ? "collapsed" : "expanded"}
      className={`flex h-full w-full flex-col overflow-visible border-r border-border bg-surface text-foreground transition-[width] duration-200 ease-out ${
        mobile ? "max-w-[85vw]" : ""
      }`}
    >
      <div
        className={`flex h-[72px] shrink-0 items-center border-b border-border ${
          collapsed && !mobile ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          href="/dashboard"
          onClick={onNavigate}
          aria-label="QuoteFlow home"
          title={collapsed && !mobile ? "QuoteFlow" : undefined}
          className={`flex min-w-0 items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
            collapsed && !mobile ? "justify-center" : "gap-3"
          }`}
        >
          <QuoteFlowMark size={40} className="shrink-0" />
          <span className={collapsed && !mobile ? "sr-only" : "flex min-w-0 flex-col"}>
            <span className="truncate text-[15px] font-bold tracking-tight text-foreground">
              Quote<span className="text-solar-accent">Flow</span>
            </span>
            <span className="mt-0.5 truncate text-[9px] font-semibold tracking-[0.17em] text-muted-foreground">
              SOLAR OPERATIONS
            </span>
          </span>
        </Link>

        {mobile && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div className={`shrink-0 ${collapsed && !mobile ? "px-2 py-4" : "px-3.5 pb-5 pt-5"}`}>
        <div
          className={`flex min-w-0 items-center rounded-xl border border-border bg-background/70 transition-colors ${
            collapsed && !mobile ? "justify-center p-2" : "gap-3 px-3 py-3"
          }`}
          title={collapsed && !mobile ? `${workspace.name} · ${workspace.detail}` : undefined}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary ring-1 ring-primary/10">
            <Building2 size={17} strokeWidth={1.8} aria-hidden="true" />
          </span>

          <span className={collapsed && !mobile ? "sr-only" : "min-w-0 flex-1"}>
            <span className="block truncate text-[12px] font-semibold text-foreground">
              {workspace.name}
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
              {workspace.detail}
            </span>
          </span>

          {!collapsed && !mobile && (
            <span
              aria-hidden="true"
              title={workspace.isConfigured ? "Company profile configured" : "Company profile not configured"}
              className={`size-2 shrink-0 rounded-full ${
                workspace.isConfigured ? "bg-success" : "bg-warning"
              }`}
            />
          )}
        </div>
      </div>

      <nav
        aria-label="Main navigation"
        className={`min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain pb-4 ${
          collapsed && !mobile ? "px-2" : "px-3"
        }`}
      >
        {NAVIGATION_GROUPS.map((group) => (
          <section key={group.label} aria-label={group.label}>
            {collapsed && !mobile ? (
              <div className="mx-auto mb-3 h-px w-8 bg-border" aria-hidden="true" />
            ) : (
              <h2 className="mb-2.5 px-3 text-[9px] font-bold tracking-[0.16em] text-muted-foreground/80">
                {group.label}
              </h2>
            )}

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
                        aria-label={collapsed && !mobile ? item.label : undefined}
                        title={collapsed && !mobile ? item.label : undefined}
                        className={`group/nav-item relative flex min-h-11 items-center rounded-xl text-[12px] font-medium outline-none transition-all duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                          collapsed && !mobile
                            ? "justify-center px-2"
                            : "gap-3 px-3"
                        } ${
                          isActive
                            ? "bg-primary font-semibold text-white shadow-sm shadow-primary/15"
                            : "text-muted hover:bg-surface-muted hover:text-foreground"
                        }`}
                      >
                        <Icon
                          size={18}
                          strokeWidth={isActive ? 2.1 : 1.8}
                          className="shrink-0"
                        />
                        <span className={collapsed && !mobile ? "sr-only" : "truncate"}>
                          {item.label}
                        </span>
                        {isActive && !collapsed && !mobile && (
                          <span className="ml-auto size-1.5 shrink-0 rounded-full bg-white/90" aria-hidden="true" />
                        )}
                      </Link>
                    ) : (
                      <div
                        aria-disabled="true"
                        aria-label={collapsed && !mobile ? `${item.label}, coming soon` : undefined}
                        title={collapsed && !mobile ? `${item.label} — Coming soon` : "This section will be enabled when its page is built."}
                        className={`flex min-h-11 cursor-not-allowed items-center rounded-xl text-[12px] text-muted-foreground/75 ${
                          collapsed && !mobile ? "justify-center px-2" : "gap-3 px-3"
                        }`}
                      >
                        <Icon size={18} strokeWidth={1.8} className="shrink-0" />
                        <span className={collapsed && !mobile ? "sr-only" : "truncate"}>
                          {item.label}
                        </span>
                        {!collapsed && !mobile && (
                          <span className="ml-auto rounded-md border border-border bg-background px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground">
                            SOON
                          </span>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className={`mt-auto shrink-0 border-t border-border pt-3 ${collapsed && !mobile ? "px-2 pb-3" : "px-3 pb-3"}`}>
        <div className="mb-3">
          <Link
            href="/settings"
            title={collapsed && !mobile ? "Settings" : undefined}
            className={`flex min-h-10 items-center rounded-xl text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary hover:bg-surface-muted hover:text-foreground ${
              collapsed && !mobile ? "justify-center px-2" : "gap-3 px-3"
            } text-muted-foreground`}
          >
            <Settings size={17} strokeWidth={1.8} className="shrink-0" />
            <span className={collapsed && !mobile ? "sr-only" : ""}>Settings</span>
          </Link>
        </div>

        <div className="relative">
          <details className="group/account">
            <summary
              aria-label={`Open account menu for ${user.name}`}
              title={collapsed && !mobile ? `${user.name}${user.email ? ` · ${user.email}` : ""}` : undefined}
              className={`flex cursor-pointer list-none items-center rounded-xl bg-surface-muted/80 ring-1 ring-border/70 outline-none transition hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden ${
                collapsed && !mobile ? "justify-center p-2" : "gap-3 px-3 py-3"
              }`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-primary ring-1 ring-border shadow-sm">
                {getAccountInitials(user.name, user.email)}
              </span>
              <span className={collapsed && !mobile ? "sr-only" : "min-w-0 flex-1"}>
                <span className="block truncate text-[11px] font-semibold text-foreground">
                  {user.name}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                  {user.email || "Signed in"}
                </span>
              </span>
              {!collapsed && !mobile && (
                <ChevronsUpDown size={15} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
            </summary>

            <div
              className={`absolute bottom-full z-50 mb-2 rounded-xl border border-border bg-surface p-2 shadow-xl ${
                collapsed && !mobile ? "left-full ml-2 w-64" : "inset-x-0"
              }`}
            >
              <div className="flex items-center gap-3 rounded-lg px-2 py-2">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
                  {getAccountInitials(user.name, user.email)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-foreground">
                    {user.name}
                  </span>
                  {user.email && (
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {user.email}
                    </span>
                  )}
                </span>
              </div>
              <div className="my-2 h-px bg-border" />
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-danger transition hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <LogOut size={15} aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>
          </details>
        </div>
      </div>
    </aside>
  );
}

function AppShellContent({ children, user, workspace, signOutAction }: AppShellClientProps) {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(sidebarCollapsedSnapshot);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const cookie = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${SIDEBAR_COOKIE}=`));
    const collapsed = cookie?.split("=")[1] === "true";

    sidebarCollapsedSnapshot = collapsed;

    const frame = window.requestAnimationFrame(() => {
      setSidebarCollapsed(collapsed);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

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

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current;
      sidebarCollapsedSnapshot = next;
      document.cookie = `${SIDEBAR_COOKIE}=${next}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}; samesite=lax`;
      return next;
    });
  }

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <div
        id="desktop-sidebar"
        className={`sticky top-0 z-40 hidden h-dvh shrink-0 transition-[width] duration-200 ease-out lg:block ${
          sidebarCollapsed ? "w-[76px]" : "w-[272px]"
        }`}
      >
        <Sidebar collapsed={sidebarCollapsed} user={user} signOutAction={signOutAction} workspace={workspace} />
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
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[272px] max-w-[85vw] border-0 bg-transparent p-0 text-foreground shadow-2xl backdrop:bg-slate-950/40"
      >
        <Sidebar mobile onNavigate={closeMobileNavigation} user={user} signOutAction={signOutAction} workspace={workspace} />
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
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
            >
              <Menu size={20} />
            </button>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-controls="desktop-sidebar"
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={17} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={17} strokeWidth={1.8} aria-hidden="true" />
              )}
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

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-medium text-muted">
              <span className="size-1.5 rounded-full bg-success" />
              Signed in
            </span>
          </div>
        </header>

        <main className="mx-auto min-h-0 w-full max-w-[1600px] flex-1 px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShellClient({
  children,
  user,
  workspace,
  signOutAction,
}: AppShellClientProps) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <ToastProvider>
        <AppShellContent user={user} workspace={workspace} signOutAction={signOutAction}>
          {children}
        </AppShellContent>
      </ToastProvider>
    </Suspense>
  );
}
