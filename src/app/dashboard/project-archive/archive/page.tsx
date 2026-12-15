import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { canViewProjectArchive } from "@/lib/project-archive/access";
import ProjectArchiveGrid from "@/components/dashboard/project-archive/ProjectArchiveGrid";

export default async function ProjectArchivePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!canViewProjectArchive(user.role)) {
    redirect("/dashboard");
  }
  return (
    <ProjectArchiveGrid
      title="Archive"
      description="Kumpulan arsip proyek berdasarkan tahun. Klik kartu untuk membuka tautan Google Drive pada tab baru."
    />
  );
}
