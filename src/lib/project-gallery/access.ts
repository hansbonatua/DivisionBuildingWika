import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";

// Feature-level access for Project Gallery (a PDOC submenu).
//
// Reading reuses DOCUMENTATION_VIEW (the PDOC read permission). Admin receives
// PROJECT_GALLERY_MANAGE through the central super-application rule; Head
// Office manages. Account status is checked by the service layer, exactly like
// the other enterprise modules.

export class ProjectGalleryForbiddenError extends Error {
  constructor(message = "Akses Gallery Project ditolak") {
    super(message);
    this.name = "ProjectGalleryForbiddenError";
  }
}

export class ProjectGalleryNotFoundError extends Error {
  constructor(message = "Data Gallery Project tidak ditemukan") {
    super(message);
    this.name = "ProjectGalleryNotFoundError";
  }
}

export class ProjectGalleryConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectGalleryConflictError";
  }
}

export class ProjectGalleryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectGalleryValidationError";
  }
}

export function canViewProjectGallery(role: string): boolean {
  return hasPermission(role, PERMISSIONS.DOCUMENTATION_VIEW);
}

export function canManageProjectGallery(role: string): boolean {
  return hasPermission(role, PERMISSIONS.PROJECT_GALLERY_MANAGE);
}

export function assertProjectGalleryViewAccess(role: string): void {
  if (!canViewProjectGallery(role)) {
    throw new ProjectGalleryForbiddenError();
  }
}

export function assertProjectGalleryManageAccess(role: string): void {
  if (!canManageProjectGallery(role)) {
    throw new ProjectGalleryForbiddenError();
  }
}
