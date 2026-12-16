import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";

// Feature-level access for Stakeholder.
//
// Admin receives both permissions through the central super-application rule;
// Head Office manages; Management and Project are read-only. Account status is
// checked by the service layer, exactly like the other enterprise modules.

export class StakeholderForbiddenError extends Error {
  constructor(message = "Akses Stakeholder ditolak") {
    super(message);
    this.name = "StakeholderForbiddenError";
  }
}

export class StakeholderNotFoundError extends Error {
  constructor(message = "Stakeholder tidak ditemukan") {
    super(message);
    this.name = "StakeholderNotFoundError";
  }
}

export class StakeholderConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StakeholderConflictError";
  }
}

export class StakeholderValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StakeholderValidationError";
  }
}

export function canViewStakeholder(role: string): boolean {
  return hasPermission(role, PERMISSIONS.STAKEHOLDER_VIEW);
}

export function canManageStakeholder(role: string): boolean {
  return hasPermission(role, PERMISSIONS.STAKEHOLDER_MANAGE);
}

export function assertStakeholderViewAccess(role: string): void {
  if (!canViewStakeholder(role)) {
    throw new StakeholderForbiddenError();
  }
}

export function assertStakeholderManageAccess(role: string): void {
  if (!canManageStakeholder(role)) {
    throw new StakeholderForbiddenError();
  }
}
