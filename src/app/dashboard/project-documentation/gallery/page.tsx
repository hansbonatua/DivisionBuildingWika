import { getCurrentUser } from "@/lib/auth/current-user";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import ProjectGalleryAdminPage from "@/components/dashboard/project-gallery/ProjectGalleryAdminPage";

// The namespace layout already enforces auth and DOCUMENTATION_VIEW. This page
// only resolves the write capability for the Gallery Project client.
export default async function ProjectDocumentationGalleryPage() {
  const user = await getCurrentUser();
  const canManage = user
    ? hasPermission(user.role, PERMISSIONS.PROJECT_GALLERY_MANAGE)
    : false;

  return <ProjectGalleryAdminPage canManage={canManage} />;
}
