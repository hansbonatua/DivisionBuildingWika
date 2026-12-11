import {
  TechnicalHelpForbiddenError,
  canManageTechnicalHelp,
  canViewTechnicalHelp,
} from "@/lib/technical-help/access";
import {
  deleteRow,
  findRowById,
  insertRow,
  listRows,
  nameExists,
  updateRow,
  type TechnicalHelpLinkRow,
} from "@/lib/technical-help/repository";
import type { TechnicalHelpLinkInput } from "@/lib/technical-help/schema";
import type { TechnicalHelpLinkDto } from "@/lib/technical-help/types";
import { isUniqueViolation } from "@/lib/pg/errors";

// Wibex Help Assistant service.
//
// Responsibilities: authorization (defense in depth, again), the duplicate-name
// rule and the DTO projection. Route handlers only parse HTTP and map errors;
// the repository only touches rows.
//
// Links are a flat collection with no version column: last write wins, and the
// Admin dialog always submits the full row it just read.

export type TechnicalHelpActor = {
  id: string;
  role: string;
};

export class TechnicalHelpLinkNotFoundError extends Error {
  constructor(message = "Bantuan tidak ditemukan") {
    super(message);
    this.name = "TechnicalHelpLinkNotFoundError";
  }
}

export class TechnicalHelpDuplicateNameError extends Error {
  constructor(message = "Nama bantuan sudah dipakai") {
    super(message);
    this.name = "TechnicalHelpDuplicateNameError";
  }
}

function assertCanView(actor: TechnicalHelpActor): void {
  if (!canViewTechnicalHelp(actor.role)) {
    throw new TechnicalHelpForbiddenError("Akses Bantuan Teknis ditolak");
  }
}

function assertCanManage(actor: TechnicalHelpActor): void {
  if (!canManageTechnicalHelp(actor.role)) {
    throw new TechnicalHelpForbiddenError();
  }
}

function toDto(row: TechnicalHelpLinkRow): TechnicalHelpLinkDto {
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt.toISOString(),
    // A row edited at least once shows its last editor; a never-edited row
    // shows nobody (the creator is already recorded as author).
    updatedByName: row.updatedByName,
  };
}

/** The help links in display order. An empty list is a valid, normal state. */
export async function listTechnicalHelpLinks(
  actor: TechnicalHelpActor,
): Promise<TechnicalHelpLinkDto[]> {
  assertCanView(actor);
  const rows = await listRows();
  return rows.map(toDto);
}

export async function createTechnicalHelpLink(
  actor: TechnicalHelpActor,
  input: TechnicalHelpLinkInput,
): Promise<TechnicalHelpLinkDto> {
  assertCanManage(actor);

  if (await nameExists(input.name)) {
    throw new TechnicalHelpDuplicateNameError();
  }

  let id: string;
  try {
    id = await insertRow({
      name: input.name,
      url: input.url,
      // New links go to the end of the bubble; the Admin can reorder later.
      sortOrder: 0,
      actorId: actor.id,
    });
  } catch (error) {
    // A concurrent create with the same name: the unique index is the source of
    // truth, so the race becomes the documented 409 instead of a 500.
    if (isUniqueViolation(error)) {
      throw new TechnicalHelpDuplicateNameError();
    }
    throw error;
  }

  const saved = await findRowById(id);
  if (!saved) {
    throw new TechnicalHelpLinkNotFoundError();
  }
  return toDto(saved);
}

export async function updateTechnicalHelpLink(
  actor: TechnicalHelpActor,
  id: string,
  input: TechnicalHelpLinkInput,
): Promise<TechnicalHelpLinkDto> {
  assertCanManage(actor);

  const existing = await findRowById(id);
  if (!existing) {
    throw new TechnicalHelpLinkNotFoundError();
  }

  if (await nameExists(input.name, id)) {
    throw new TechnicalHelpDuplicateNameError();
  }

  try {
    const updated = await updateRow(id, {
      name: input.name,
      url: input.url,
      actorId: actor.id,
    });
    if (!updated) {
      throw new TechnicalHelpLinkNotFoundError();
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new TechnicalHelpDuplicateNameError();
    }
    throw error;
  }

  const saved = await findRowById(id);
  if (!saved) {
    throw new TechnicalHelpLinkNotFoundError();
  }
  return toDto(saved);
}

export async function deleteTechnicalHelpLink(
  actor: TechnicalHelpActor,
  id: string,
): Promise<{ deleted: true }> {
  assertCanManage(actor);

  const removed = await deleteRow(id);
  if (!removed) {
    throw new TechnicalHelpLinkNotFoundError();
  }
  return { deleted: true };
}
