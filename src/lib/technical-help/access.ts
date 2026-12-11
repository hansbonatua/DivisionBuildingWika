import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";

// Wibex Help Assistant access helper — pure and dependency-free (safe for route
// handlers, server page guards and Client Components), like every other module
// access helper.
//
// VIEW: every canonical role (Admin through the super-application shortcut).
// MANAGE: Admin only, by construction — TECHNICAL_HELP_MANAGE has an empty
// non-Admin role list, so Head Office, Management, Project and any unknown role
// string fall through to `false`.
//
// There is no per-user capability here: the bubble is identical for every
// authenticated role, and only Admin may change it.

export function canViewTechnicalHelp(role: string): boolean {
  return hasPermission(role, PERMISSIONS.TECHNICAL_HELP_VIEW);
}

export function canManageTechnicalHelp(role: string): boolean {
  return hasPermission(role, PERMISSIONS.TECHNICAL_HELP_MANAGE);
}

// Raised by the service layer's defense-in-depth assertion so a permission
// denial can never surface as a 500 when the route guard was somehow skipped.
export class TechnicalHelpForbiddenError extends Error {
  constructor(message = "Akses Bantuan Teknis hanya untuk Admin") {
    super(message);
    this.name = "TechnicalHelpForbiddenError";
  }
}
