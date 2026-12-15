import { isForeignKeyViolation, isUniqueViolation } from "@/lib/pg/errors";
import {
  ProjectArchiveConflictError,
  ProjectArchiveForbiddenError,
  ProjectArchiveNotFoundError,
  ProjectArchiveValidationError,
  assertProjectArchiveManageAccess,
  assertProjectArchiveViewAccess,
} from "@/lib/project-archive/access";
import {
  ARCHIVE_MAX_YEAR,
  ARCHIVE_MIN_YEAR,
  PROJECT_ARCHIVE_PAGE_SIZE,
} from "@/lib/project-archive/constants";
import {
  buildDriveThumbnailUrl,
  extractDriveFileId,
  isGoogleDriveUrl,
} from "@/lib/project-archive/drive";
import {
  countArchiveRows,
  deleteArchiveById,
  findDuplicateArchive,
  getArchiveById,
  insertArchive,
  listArchiveRows,
  listArchiveYears,
  updateArchiveById,
  type ProjectArchiveRow,
} from "@/lib/project-archive/repository";
import type {
  CreateProjectArchiveInput,
  ProjectArchiveListQuery,
  UpdateProjectArchiveInput,
} from "@/lib/project-archive/schema";

// Business rules for Project Archive.
//
// Trust boundary: the browser submits a Drive URL, not a thumbnail. The DTO
// derives the thumbnail URL from the extracted Drive file id, or null when the
// URL shape carries no file id.

export type ProjectArchiveActor = {
  id: string;
  role: string;
  status: string;
};

export type ProjectArchiveDto = {
  id: string;
  name: string;
  year: number;
  drive_url: string;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectArchiveListResult = {
  items: ProjectArchiveDto[];
  total: number;
  page: number;
  page_size: number;
  available_years: number[];
};

function assertActive(actor: ProjectArchiveActor): void {
  if (actor.status !== "active") {
    throw new ProjectArchiveForbiddenError();
  }
}

function assertViewActor(actor: ProjectArchiveActor): void {
  assertActive(actor);
  assertProjectArchiveViewAccess(actor.role);
}

function assertManageActor(actor: ProjectArchiveActor): void {
  assertActive(actor);
  assertProjectArchiveManageAccess(actor.role);
}

function normalizeName(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > 200) {
    throw new ProjectArchiveValidationError(
      "Nama arsip harus 1–200 karakter",
    );
  }
  return normalized;
}

function normalizeYear(value: number): number {
  if (
    !Number.isInteger(value) ||
    value < ARCHIVE_MIN_YEAR ||
    value > ARCHIVE_MAX_YEAR
  ) {
    throw new ProjectArchiveValidationError(
      `Tahun harus ${ARCHIVE_MIN_YEAR}–${ARCHIVE_MAX_YEAR}`,
    );
  }
  return value;
}

function normalizeDriveUrl(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > 2000) {
    throw new ProjectArchiveValidationError(
      "URL Google Drive harus 1–2.000 karakter",
    );
  }
  if (!isGoogleDriveUrl(normalized)) {
    throw new ProjectArchiveValidationError(
      "URL harus berupa tautan https://drive.google.com atau https://docs.google.com",
    );
  }
  return normalized;
}

function hasSqlState(error: unknown, code: string, depth = 0): boolean {
  if (depth > 3 || typeof error !== "object" || error === null) {
    return false;
  }
  const state = (error as { code?: unknown }).code;
  if (state === code) return true;
  const cause = (error as { cause?: unknown }).cause;
  return cause === error ? false : hasSqlState(cause, code, depth + 1);
}

function mapWriteError(error: unknown): never {
  if (
    error instanceof ProjectArchiveForbiddenError ||
    error instanceof ProjectArchiveNotFoundError ||
    error instanceof ProjectArchiveConflictError ||
    error instanceof ProjectArchiveValidationError
  ) {
    throw error;
  }
  if (isUniqueViolation(error)) {
    throw new ProjectArchiveConflictError(
      "Arsip proyek dengan tahun dan nama tersebut sudah ada",
    );
  }
  if (isForeignKeyViolation(error)) {
    throw new ProjectArchiveConflictError(
      "Data terkait sudah tidak tersedia. Muat ulang data terbaru.",
    );
  }
  if (hasSqlState(error, "23514")) {
    throw new ProjectArchiveValidationError(
      "Data Project Archive tidak memenuhi aturan database.",
    );
  }
  throw error;
}

function toDto(row: ProjectArchiveRow): ProjectArchiveDto {
  const fileId = extractDriveFileId(row.driveUrl);
  return {
    id: row.id,
    name: row.name,
    year: row.year,
    drive_url: row.driveUrl,
    thumbnail_url: fileId ? buildDriveThumbnailUrl(fileId) : null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

async function loadArchive(id: string): Promise<ProjectArchiveDto> {
  const row = await getArchiveById(id);
  if (!row) {
    throw new ProjectArchiveNotFoundError();
  }
  return toDto(row);
}

export async function listProjectArchives(
  actor: ProjectArchiveActor,
  query: ProjectArchiveListQuery,
): Promise<ProjectArchiveListResult> {
  assertViewActor(actor);

  const page = query.page ?? 1;
  const [rows, total, years] = await Promise.all([
    listArchiveRows({
      search: query.q,
      year: query.year,
      limit: PROJECT_ARCHIVE_PAGE_SIZE,
      offset: (page - 1) * PROJECT_ARCHIVE_PAGE_SIZE,
    }),
    countArchiveRows({ search: query.q, year: query.year }),
    listArchiveYears(),
  ]);

  return {
    items: rows.map(toDto),
    total,
    page,
    page_size: PROJECT_ARCHIVE_PAGE_SIZE,
    available_years: years,
  };
}

export async function getProjectArchive(
  actor: ProjectArchiveActor,
  id: string,
): Promise<ProjectArchiveDto> {
  assertViewActor(actor);
  return loadArchive(id);
}

export async function createProjectArchive(
  actor: ProjectArchiveActor,
  input: CreateProjectArchiveInput,
): Promise<ProjectArchiveDto> {
  assertManageActor(actor);

  const name = normalizeName(input.name);
  const year = normalizeYear(input.year);
  const driveUrl = normalizeDriveUrl(input.drive_url);

  const duplicate = await findDuplicateArchive({ name, year });
  if (duplicate) {
    throw new ProjectArchiveConflictError(
      "Arsip proyek dengan tahun dan nama tersebut sudah ada",
    );
  }

  let id: string;
  try {
    id = await insertArchive({
      name,
      year,
      driveUrl,
      createdBy: actor.id,
    });
  } catch (error) {
    mapWriteError(error);
  }

  return loadArchive(id);
}

export async function updateProjectArchive(
  actor: ProjectArchiveActor,
  id: string,
  input: UpdateProjectArchiveInput,
): Promise<ProjectArchiveDto> {
  assertManageActor(actor);

  const current = await getArchiveById(id);
  if (!current) {
    throw new ProjectArchiveNotFoundError();
  }

  const name = normalizeName(input.name);
  const year = normalizeYear(input.year);
  const driveUrl = normalizeDriveUrl(input.drive_url);

  const duplicate = await findDuplicateArchive({
    idToExclude: id,
    name,
    year,
  });
  if (duplicate) {
    throw new ProjectArchiveConflictError(
      "Arsip proyek dengan tahun dan nama tersebut sudah ada",
    );
  }

  let updated: ProjectArchiveRow | null;
  try {
    updated = await updateArchiveById(id, {
      name,
      year,
      driveUrl,
      updatedBy: actor.id,
    });
  } catch (error) {
    mapWriteError(error);
  }
  if (!updated) {
    throw new ProjectArchiveNotFoundError();
  }

  return toDto(updated);
}

export async function deleteProjectArchive(
  actor: ProjectArchiveActor,
  id: string,
): Promise<{ deleted: true; id: string }> {
  assertManageActor(actor);

  const current = await getArchiveById(id);
  if (!current) {
    throw new ProjectArchiveNotFoundError();
  }

  let deletedId: string | null;
  try {
    deletedId = await deleteArchiveById(id);
  } catch (error) {
    mapWriteError(error);
  }
  if (!deletedId) {
    throw new ProjectArchiveNotFoundError();
  }

  return { deleted: true, id: deletedId };
}
