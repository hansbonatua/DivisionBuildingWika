import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";

// Feature-level access for Project Archive.
//
// Admin receives both permissions through the central super-application rule;
// Head Office manages; Management and Project are read-only. Account status is
// checked by the service layer, exactly like the other enterprise modules.

export class ProjectArchiveForbiddenError extends Error {
  constructor(message = "Akses Project Archive ditolak") {
    super(message);
    this.name = "ProjectArchiveForbiddenError";
  }
}

export class ProjectArchiveNotFoundError extends Error {
  constructor(message = "Arsip proyek tidak ditemukan") {
    super(message);
    this.name = "ProjectArchiveNotFoundError";
  }
}

export class ProjectArchiveConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectArchiveConflictError";
  }
}

export class ProjectArchiveValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectArchiveValidationError";
  }
}

export function canViewProjectArchive(role: string): boolean {
  return hasPermission(role, PERMISSIONS.PROJECT_ARCHIVE_VIEW);
}

export function canManageProjectArchive(role: string): boolean {
  return hasPermission(role, PERMISSIONS.PROJECT_ARCHIVE_MANAGE);
}

export function assertProjectArchiveViewAccess(role: string): void {
  if (!canViewProjectArchive(role)) {
    throw new ProjectArchiveForbiddenError();
  }
}

export function assertProjectArchiveManageAccess(role: string): void {
  if (!canManageProjectArchive(role)) {
    throw new ProjectArchiveForbiddenError();
  }
}
