import { Suspense, type ReactNode } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { signOutAction } from "@/app/auth-actions";
import { AppShellClient } from "@/components/layout/app-shell-client";
import { WorkspaceLoading } from "@/components/layout/loading-skeletons";

type AppShellProps = {
  children: ReactNode;
};

async function AuthenticatedAppShell({ children }: AppShellProps) {
  const [session, companySetting] = await Promise.all([
    auth(),
    prisma.companySetting
      .findUnique({
        where: { id: 1 },
        select: {
          company_name: true,
          notification_email: true,
        },
      })
      .catch((error: unknown) => {
        // Workspace branding is non-critical; keep the app usable if settings are unavailable.
        console.error("Could not load QuoteFlow company settings:", error);
        return null;
      }),
  ]);

  const email = session?.user?.email?.trim() ?? "";
  const name = session?.user?.name?.trim() || email.split("@")[0] || "Account";

  const companyName = companySetting?.company_name.trim() ?? "";
  const notificationEmail = companySetting?.notification_email.trim() ?? "";
  const isConfigured = Boolean(companyName);

  const workspace = {
    name: companyName || "QuoteFlow Workspace",
    detail: isConfigured
      ? notificationEmail || "Company workspace"
      : "Company profile not configured",
    isConfigured,
  };

  return (
    <AppShellClient
      user={{ name, email }}
      workspace={workspace}
      signOutAction={signOutAction}
    >
      {children}
    </AppShellClient>
  );
}

export function AppShell({ children }: AppShellProps) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <AuthenticatedAppShell>{children}</AuthenticatedAppShell>
    </Suspense>
  );
}
