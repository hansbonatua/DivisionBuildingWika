import { redirect } from "next/navigation";
import { requireUser, UnauthenticatedError, type SafeUser } from "@/lib/auth/current-user";
import { canManageTechnicalHelp } from "@/lib/technical-help/access";
import { listTechnicalHelpLinks } from "@/lib/technical-help/service";
import type { TechnicalHelpLinkDto } from "@/lib/technical-help/types";
import DashboardShell from "@/components/dashboard/DashboardShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // `mslAccess` is carried to the shell so the future MSL sidebar entry can be
  // derived without another server round-trip or a layout refactor.
  // Keep the full SafeUser shape: the shell needs photoUrl so the header can
  // render the uploaded photo instead of initials.
  let user: SafeUser;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      redirect("/login");
    }
    throw error;
  }

  // Wibex Help Assistant. The list is read HERE, once per dashboard render, and
  // handed to the shell as props: the browser never needs a second request and
  // the bubble is present in the first HTML. `canManageHelp` is derived from the
  // server session only — it hides the wrench, it does not grant anything (the
  // API re-checks TECHNICAL_HELP_MANAGE on every mutation).
  const canManageHelp = canManageTechnicalHelp(user.role);
  let helpLinks: TechnicalHelpLinkDto[] = [];
  try {
    helpLinks = await listTechnicalHelpLinks({ id: user.id, role: user.role });
  } catch (error) {
    // The assistant is a convenience, never a dependency. A failure here (for
    // example migration 0032 not applied yet) must not take the whole dashboard
    // down, so the robot simply renders without a bubble.
    console.error("Failed to load technical help links", error);
  }

  return (
    <DashboardShell
      user={user}
      helpLinks={helpLinks}
      canManageHelp={canManageHelp}
    >
      {children}
    </DashboardShell>
  );
}
