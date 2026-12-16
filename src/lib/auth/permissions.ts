import type { UserRole } from "@/lib/users/roles";
import {
  HEAD_OFFICE_ROLE,
  MANAGEMENT_ROLE,
  PROJECT_ROLE,
  isAdmin,
} from "@/lib/users/roles";

// Central FEATURE-level permission layer.
//
// Pure and dependency-free (no DB, no cookies, no server-only imports) so the
// same rules can be used by route handlers, server layout guards, services and
// Client Components.
//
// Admin = SUPER APPLICATION: `hasPermission()` returns true for Admin on every
// feature permission. That shortcut is deliberately scoped to feature-level
// eligibility only. It must never be used to bypass authentication, active /
// suspended account rules, field validation, immutable domain fields, FK
// constraints, last-active-Admin protection or any other integrity rule.
//
// Record-level rules (e.g. Program Kerja RI requiring PIC assignment for Head
// Office) do NOT belong here; they stay in the owning module's access helper.

export const PERMISSIONS = {
  CMS_MANAGE: "CMS_MANAGE",
  USER_MANAGE: "USER_MANAGE",

  PROGRAM_KERJA_VIEW: "PROGRAM_KERJA_VIEW",
  PROGRAM_KERJA_MANAGE: "PROGRAM_KERJA_MANAGE",
  PROGRAM_KERJA_EDIT_RI: "PROGRAM_KERJA_EDIT_RI",

  TEMPLATE_FORM_VIEW: "TEMPLATE_FORM_VIEW",
  TEMPLATE_FORM_MANAGE: "TEMPLATE_FORM_MANAGE",

  MASTER_PROJECT_VIEW: "MASTER_PROJECT_VIEW",
  MASTER_PROJECT_CREATE: "MASTER_PROJECT_CREATE",
  MASTER_PROJECT_EDIT: "MASTER_PROJECT_EDIT",
  MASTER_PROJECT_DELETE: "MASTER_PROJECT_DELETE",
  MASTER_PROJECT_PHOTOS_MANAGE: "MASTER_PROJECT_PHOTOS_MANAGE",

  ENGINEERING_DATABASE_VIEW: "ENGINEERING_DATABASE_VIEW",
  ENGINEERING_DATABASE_MANAGE: "ENGINEERING_DATABASE_MANAGE",

  GREEN_BUILDING_ESG_VIEW: "GREEN_BUILDING_ESG_VIEW",
  GREEN_BUILDING_ESG_MANAGE: "GREEN_BUILDING_ESG_MANAGE",

  KNOWLEDGE_MANAGEMENT_VIEW: "KNOWLEDGE_MANAGEMENT_VIEW",
  KNOWLEDGE_MANAGEMENT_MANAGE: "KNOWLEDGE_MANAGEMENT_MANAGE",

  METODE_KERJA_VIEW: "METODE_KERJA_VIEW",
  METODE_KERJA_MANAGE: "METODE_KERJA_MANAGE",
  METODE_KERJA_DELETE: "METODE_KERJA_DELETE",

  REGULATION_VIEW: "REGULATION_VIEW",
  REGULATION_MANAGE: "REGULATION_MANAGE",

  CALCULATION_SHEET_VIEW: "CALCULATION_SHEET_VIEW",
  CALCULATION_SHEET_MANAGE: "CALCULATION_SHEET_MANAGE",

  LEARNING_VIEW: "LEARNING_VIEW",
  LEARNING_MANAGE: "LEARNING_MANAGE",

  DOCUMENTATION_VIEW: "DOCUMENTATION_VIEW",
  DOCUMENTATION_MANAGE: "DOCUMENTATION_MANAGE",

  BERKAS_VIEW: "BERKAS_VIEW",
  BERKAS_CREATE: "BERKAS_CREATE",
  BERKAS_VALIDATE: "BERKAS_VALIDATE",
  BERKAS_DOWNLOAD: "BERKAS_DOWNLOAD",
  BERKAS_DELETE: "BERKAS_DELETE",

  MSL_VIEW: "MSL_VIEW",
  MSL_MANAGE: "MSL_MANAGE",

  ORGANIZATION_STRUCTURE_VIEW: "ORGANIZATION_STRUCTURE_VIEW",
  ORGANIZATION_STRUCTURE_MANAGE: "ORGANIZATION_STRUCTURE_MANAGE",

  DASHBOARD_SASAA_VIEW: "DASHBOARD_SASAA_VIEW",

  // Wibex Help Assistant: every canonical role may read the help links (the
  // robot bubble is part of the dashboard for everyone); managing them is
  // Admin-only by construction (empty non-Admin list below).
  TECHNICAL_HELP_VIEW: "TECHNICAL_HELP_VIEW",
  TECHNICAL_HELP_MANAGE: "TECHNICAL_HELP_MANAGE",

  // Project Archive: every canonical role may read the archive catalogue;
  // Admin (super-application) and Head Office manage it.
  PROJECT_ARCHIVE_VIEW: "PROJECT_ARCHIVE_VIEW",
  PROJECT_ARCHIVE_MANAGE: "PROJECT_ARCHIVE_MANAGE",

  // Project Gallery (PDOC submenu): reading reuses DOCUMENTATION_VIEW; Admin
  // (super-application) and Head Office manage it.
  PROJECT_GALLERY_MANAGE: "PROJECT_GALLERY_MANAGE",

  // Stakeholder: every canonical role may read the directory; Admin
  // (super-application) and Head Office manage it.
  STAKEHOLDER_VIEW: "STAKEHOLDER_VIEW",
  STAKEHOLDER_MANAGE: "STAKEHOLDER_MANAGE",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// Non-Admin role mapping for every permission. Admin is intentionally absent:
// it is granted centrally by the super-application shortcut in hasPermission()
// instead of being repeated in every role array (and therefore impossible to
// forget).
//
// CMS_MANAGE, USER_MANAGE, and MASTER_PROJECT_PHOTOS_MANAGE are Admin-only by
// construction (empty role lists). DASHBOARD_SASAA_VIEW is the SASAA read model
// and is available to every canonical role.
const NON_ADMIN_PERMISSION_ROLES: Record<Permission, readonly UserRole[]> = {
  CMS_MANAGE: [],
  USER_MANAGE: [],

  PROGRAM_KERJA_VIEW: [HEAD_OFFICE_ROLE, MANAGEMENT_ROLE],
  PROGRAM_KERJA_MANAGE: [HEAD_OFFICE_ROLE],
  PROGRAM_KERJA_EDIT_RI: [HEAD_OFFICE_ROLE],


  TEMPLATE_FORM_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  TEMPLATE_FORM_MANAGE: [HEAD_OFFICE_ROLE],

  MASTER_PROJECT_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  MASTER_PROJECT_CREATE: [HEAD_OFFICE_ROLE],
  MASTER_PROJECT_EDIT: [HEAD_OFFICE_ROLE, PROJECT_ROLE],
  MASTER_PROJECT_DELETE: [HEAD_OFFICE_ROLE],
  MASTER_PROJECT_PHOTOS_MANAGE: [],

  ENGINEERING_DATABASE_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  ENGINEERING_DATABASE_MANAGE: [HEAD_OFFICE_ROLE, PROJECT_ROLE],

  // Database Green Building & ESG — Sertifikasi Green Building. Head Office
  // manages; Management and Project are read-only. Admin receives both through
  // the super-application rule. This is separate from the legacy CMS
  // Green Building module (`CMS_MANAGE`, Admin-only).
  GREEN_BUILDING_ESG_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  GREEN_BUILDING_ESG_MANAGE: [HEAD_OFFICE_ROLE],

  // Knowledge Management is its own top-level sidebar module (a sibling of
  // Program Kerja) with a SEPARATE permission namespace: Admin and Head Office
  // manage, Management and Project are view-only. Program Kerja itself stays
  // invisible to the Project role (PROGRAM_KERJA_VIEW is unchanged).
  KNOWLEDGE_MANAGEMENT_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  KNOWLEDGE_MANAGEMENT_MANAGE: [HEAD_OFFICE_ROLE],

  // Metode Kerja Standar is its own master-reference module. Admin is granted
  // all permissions by the super-application rule; Head Office may create/edit
  // but never delete; Management and Project are read-only.
  METODE_KERJA_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  METODE_KERJA_MANAGE: [HEAD_OFFICE_ROLE],
  METODE_KERJA_DELETE: [],

  // Standard & Regulation: Head Office manages; Management and Project are
  // read-only. Admin receives both permissions through the super-application
  // rule. Delete is part of REGULATION_MANAGE (no separate delete permission).
  REGULATION_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  REGULATION_MANAGE: [HEAD_OFFICE_ROLE],

  // Calculation Sheet Template is a FLAT master reference. Head Office has
  // full CRUD (including delete, unlike MKS), Management and Project are
  // read-only, and Admin receives both through the super-application rule.
  CALCULATION_SHEET_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  CALCULATION_SHEET_MANAGE: [HEAD_OFFICE_ROLE],

  // Building Learning Center: every canonical role may read the catalogue
  // (sharing sessions, training, certificates). Only Admin (super-application)
  // and Head Office manage it, which is what makes Admin Control Admin/HO-only.
  LEARNING_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  LEARNING_MANAGE: [HEAD_OFFICE_ROLE],

  // Project Documentation is driven by Master Project rows. Admin receives
  // both permissions through the super-application rule. Head Office and
  // Project may manage every project; Management is read-only.
  DOCUMENTATION_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  DOCUMENTATION_MANAGE: [HEAD_OFFICE_ROLE, PROJECT_ROLE],

  // Berkas: Admin receives all five through the super-application rule.
  // Head Office and Management may create and validate; Project is read-only
  // and may download. Validation itself is still record-scoped: a user must be
  // the validator assigned to that Berkas record. BERKAS_DELETE is Admin-only
  // by construction (empty role list).
  BERKAS_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  BERKAS_CREATE: [HEAD_OFFICE_ROLE, MANAGEMENT_ROLE],
  BERKAS_VALIDATE: [HEAD_OFFICE_ROLE, MANAGEMENT_ROLE],
  BERKAS_DOWNLOAD: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  BERKAS_DELETE: [],

  // MSL Engineering: Head Office is a ROLE-level read-only viewer. Management
  // is deliberately absent from both lists — a Management user is eligible only
  // through the per-user `users.msl_access` capability, resolved by
  // @/lib/msl/access (never by the role map). Project has no access at all and
  // Admin gets both via the super-application shortcut.
  MSL_VIEW: [HEAD_OFFICE_ROLE],
  MSL_MANAGE: [],

  // Struktur Organisasi: an internal reference image. Every canonical role may
  // read it; replacing or removing it is Admin-only by construction (empty role
  // list), exactly like CMS_MANAGE and USER_MANAGE.
  ORGANIZATION_STRUCTURE_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  ORGANIZATION_STRUCTURE_MANAGE: [],

  DASHBOARD_SASAA_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],

  // The help bubble is available to every authenticated role. The wrench (CRUD)
  // is Admin-only, exactly like ORGANIZATION_STRUCTURE_MANAGE and CMS_MANAGE.
  TECHNICAL_HELP_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  TECHNICAL_HELP_MANAGE: [],

  // Project Archive: every canonical role may read; Head Office manages and
  // Admin receives both through the super-application rule.
  PROJECT_ARCHIVE_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  PROJECT_ARCHIVE_MANAGE: [HEAD_OFFICE_ROLE],

  // Project Gallery: read access reuses DOCUMENTATION_VIEW; manage is Head
  // Office, Admin receives it through the super-application rule.
  PROJECT_GALLERY_MANAGE: [HEAD_OFFICE_ROLE],

  // Stakeholder: every canonical role may read; Head Office manages and Admin
  // receives both through the super-application rule.
  STAKEHOLDER_VIEW: [HEAD_OFFICE_ROLE, PROJECT_ROLE, MANAGEMENT_ROLE],
  STAKEHOLDER_MANAGE: [HEAD_OFFICE_ROLE],
};

// Feature-level access check. Unknown role strings are never Admin and are not
// present in any role list, so they fall through to `false`.
export function hasPermission(role: string, permission: Permission): boolean {
  if (isAdmin(role)) {
    return true;
  }
  return (NON_ADMIN_PERMISSION_ROLES[permission] as readonly string[]).includes(
    role,
  );
}
