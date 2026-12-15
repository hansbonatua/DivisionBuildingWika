import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { canViewProjectArchive } from "@/lib/project-archive/access";

// Module-level guard: every Project Archive route requires PROJECT_ARCHIVE_VIEW.
// Control Archive adds its own PROJECT_ARCHIVE_MANAGE check.
export default async function ProjectArchiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!canViewProjectArchive(user.role)) {
    redirect("/dashboard");
  }
  return <>{children}</>;
}
