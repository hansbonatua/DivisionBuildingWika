import { isForeignKeyViolation, isUniqueViolation } from "@/lib/pg/errors";
import {
  ProjectGalleryConflictError,
  ProjectGalleryForbiddenError,
  ProjectGalleryNotFoundError,
  ProjectGalleryValidationError,
  assertProjectGalleryManageAccess,
  assertProjectGalleryViewAccess,
} from "@/lib/project-gallery/access";
import {
  GALLERY_LINK_MAX,
  GALLERY_NAME_MAX,
} from "@/lib/project-gallery/constants";
import {
  deleteGalleryById,
  findDuplicateGallery,
  getGalleryById,
  insertGallery,
  listGalleryRows,
  updateGalleryById,
  type ProjectGalleryRow,
} from "@/lib/project-gallery/repository";
import type {
  CreateProjectGalleryInput,
  ProjectGalleryListQuery,
  UpdateProjectGalleryInput,
} from "@/lib/project-gallery/schema";

// Business rules for Project Gallery (a PDOC submenu, independent module).
// No pagination: list returns every matching row.

export type ProjectGalleryActor = {
  id: string;
  role: string;
  status: string;
};

export type ProjectGalleryDto = {
  id: string;
  name: string;
  link: string;
  created_at: string;
  updated_at: string;
};

const DUPLICATE_MESSAGE = "Nama Proyek sudah ada di Gallery Project";

function assertActive(actor: ProjectGalleryActor): void {
  if (actor.status !== "active") {
    throw new ProjectGalleryForbiddenError();
  }
}

function assertViewActor(actor: ProjectGalleryActor): void {
  assertActive(actor);
  assertProjectGalleryViewAccess(actor.role);
}

function assertManageActor(actor: ProjectGalleryActor): void {
  assertActive(actor);
  assertProjectGalleryManageAccess(actor.role);
}

function normalizeName(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > GALLERY_NAME_MAX) {
    throw new ProjectGalleryValidationError(
      `Nama Proyek harus 1–${GALLERY_NAME_MAX} karakter`,
    );
  }
  return normalized;
}

function normalizeLink(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > GALLERY_LINK_MAX) {
    throw new ProjectGalleryValidationError(
      `Link harus 1–${GALLERY_LINK_MAX} karakter`,
    );
  }
  if (!/^https:\/\//i.test(normalized)) {
    throw new ProjectGalleryValidationError("Link harus diawali https://");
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
    error instanceof ProjectGalleryForbiddenError ||
    error instanceof ProjectGalleryNotFoundError ||
    error instanceof ProjectGalleryConflictError ||
    error instanceof ProjectGalleryValidationError
  ) {
    throw error;
  }
  if (isUniqueViolation(error)) {
    throw new ProjectGalleryConflictError(DUPLICATE_MESSAGE);
  }
  if (isForeignKeyViolation(error)) {
    throw new ProjectGalleryConflictError(
      "Data terkait sudah tidak tersedia. Muat ulang data terbaru.",
    );
  }
  if (hasSqlState(error, "23514")) {
    throw new ProjectGalleryValidationError(
      "Data Gallery Project tidak memenuhi aturan database.",
    );
  }
  throw error;
}

function toDto(row: ProjectGalleryRow): ProjectGalleryDto {
  return {
    id: row.id,
    name: row.name,
    link: row.link,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

async function loadGallery(id: string): Promise<ProjectGalleryDto> {
  const row = await getGalleryById(id);
  if (!row) {
    throw new ProjectGalleryNotFoundError();
  }
  return toDto(row);
}

export async function listProjectGallery(
  actor: ProjectGalleryActor,
  query: ProjectGalleryListQuery,
): Promise<ProjectGalleryDto[]> {
  assertViewActor(actor);

  const rows = await listGalleryRows({ search: query.q });
  return rows.map(toDto);
}

export async function getProjectGallery(
  actor: ProjectGalleryActor,
  id: string,
): Promise<ProjectGalleryDto> {
  assertViewActor(actor);
  return loadGallery(id);
}

export async function createProjectGallery(
  actor: ProjectGalleryActor,
  input: CreateProjectGalleryInput,
): Promise<ProjectGalleryDto> {
  assertManageActor(actor);

  const name = normalizeName(input.name);
  const link = normalizeLink(input.link);

  const duplicate = await findDuplicateGallery({ name });
  if (duplicate) {
    throw new ProjectGalleryConflictError(DUPLICATE_MESSAGE);
  }

  let id: string;
  try {
    id = await insertGallery({
      name,
      link,
      createdBy: actor.id,
    });
  } catch (error) {
    mapWriteError(error);
  }

  return loadGallery(id);
}

export async function updateProjectGallery(
  actor: ProjectGalleryActor,
  id: string,
  input: UpdateProjectGalleryInput,
): Promise<ProjectGalleryDto> {
  assertManageActor(actor);

  const current = await getGalleryById(id);
  if (!current) {
    throw new ProjectGalleryNotFoundError();
  }

  const name = normalizeName(input.name);
  const link = normalizeLink(input.link);

  const duplicate = await findDuplicateGallery({
    idToExclude: id,
    name,
  });
  if (duplicate) {
    throw new ProjectGalleryConflictError(DUPLICATE_MESSAGE);
  }

  let updated: ProjectGalleryRow | null;
  try {
    updated = await updateGalleryById(id, {
      name,
      link,
      updatedBy: actor.id,
    });
  } catch (error) {
    mapWriteError(error);
  }
  if (!updated) {
    throw new ProjectGalleryNotFoundError();
  }

  return toDto(updated);
}

export async function deleteProjectGallery(
  actor: ProjectGalleryActor,
  id: string,
): Promise<{ id: string }> {
  assertManageActor(actor);

  const current = await getGalleryById(id);
  if (!current) {
    throw new ProjectGalleryNotFoundError();
  }

  let deletedId: string | null;
  try {
    deletedId = await deleteGalleryById(id);
  } catch (error) {
    mapWriteError(error);
  }
  if (!deletedId) {
    throw new ProjectGalleryNotFoundError();
  }

  return { id: deletedId };
}
