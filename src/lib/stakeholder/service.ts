import { isForeignKeyViolation, isUniqueViolation } from "@/lib/pg/errors";
import {
  StakeholderConflictError,
  StakeholderForbiddenError,
  StakeholderNotFoundError,
  StakeholderValidationError,
  assertStakeholderManageAccess,
  assertStakeholderViewAccess,
} from "@/lib/stakeholder/access";
import {
  STAKEHOLDER_CATEGORIES,
  STAKEHOLDER_PAGE_SIZE,
  STAKEHOLDER_TYPES,
  type StakeholderCategory,
} from "@/lib/stakeholder/constants";
import {
  countStakeholderRows,
  deleteStakeholderById,
  findDuplicateStakeholder,
  getStakeholderById,
  insertStakeholder,
  listStakeholderRows,
  updateStakeholderById,
  type StakeholderRow,
} from "@/lib/stakeholder/repository";
import type {
  CreateStakeholderInput,
  StakeholderListQuery,
  UpdateStakeholderInput,
} from "@/lib/stakeholder/schema";

// Business rules for Stakeholder.

export type StakeholderActor = {
  id: string;
  role: string;
  status: string;
};

export type StakeholderDto = {
  id: string;
  name: string;
  type: string;
  contact_person: string;
  portfolio_url: string;
  kategori: string | null;
  kategori_lain: string | null;
  created_at: string;
  updated_at: string;
};

export type StakeholderListResult = {
  items: StakeholderDto[];
  total: number;
  page: number;
  page_size: number;
};

function assertActive(actor: StakeholderActor): void {
  if (actor.status !== "active") {
    throw new StakeholderForbiddenError();
  }
}

function assertViewActor(actor: StakeholderActor): void {
  assertActive(actor);
  assertStakeholderViewAccess(actor.role);
}

function assertManageActor(actor: StakeholderActor): void {
  assertActive(actor);
  assertStakeholderManageAccess(actor.role);
}

function normalizeName(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > 200) {
    throw new StakeholderValidationError("Nama harus 1–200 karakter");
  }
  return normalized;
}

function normalizeContactPerson(value: string): string {
  // trim() only removes leading/trailing whitespace; internal newlines stay.
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > 5000) {
    throw new StakeholderValidationError(
      "Contact person harus 1–5000 karakter",
    );
  }
  return normalized;
}

function normalizeType(value: string): string {
  if (!(STAKEHOLDER_TYPES as readonly string[]).includes(value)) {
    throw new StakeholderValidationError("Jenis tidak valid");
  }
  return value;
}

function normalizeKategori(value: string): StakeholderCategory {
  if (!(STAKEHOLDER_CATEGORIES as readonly string[]).includes(value)) {
    throw new StakeholderValidationError("Kategori tidak valid");
  }
  return value as StakeholderCategory;
}

function normalizeKategoriLain(
  kategori: StakeholderCategory,
  value: string | null | undefined,
): string | null {
  if (kategori !== "Other") {
    return null;
  }
  const normalized = (value ?? "").trim();
  if (normalized.length === 0 || normalized.length > 200) {
    throw new StakeholderValidationError(
      "Kategori lainnya harus 1–200 karakter",
    );
  }
  return normalized;
}

function normalizePortfolioUrl(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > 2000) {
    throw new StakeholderValidationError("Portofolio harus 1–2000 karakter");
  }
  try {
    const url = new URL(normalized);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("bad protocol");
    }
  } catch {
    throw new StakeholderValidationError(
      "Portofolio harus diawali http:// atau https://",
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
    error instanceof StakeholderForbiddenError ||
    error instanceof StakeholderNotFoundError ||
    error instanceof StakeholderConflictError ||
    error instanceof StakeholderValidationError
  ) {
    throw error;
  }
  if (isUniqueViolation(error)) {
    throw new StakeholderConflictError("Stakeholder dengan nama tersebut sudah ada");
  }
  if (isForeignKeyViolation(error)) {
    throw new StakeholderConflictError(
      "Data terkait sudah tidak tersedia. Muat ulang data terbaru.",
    );
  }
  if (hasSqlState(error, "23514")) {
    throw new StakeholderValidationError(
      "Data Stakeholder tidak memenuhi aturan database.",
    );
  }
  throw error;
}

function toDto(row: StakeholderRow): StakeholderDto {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    contact_person: row.contactPerson,
    portfolio_url: row.portfolioUrl,
    kategori: row.kategori,
    kategori_lain: row.kategoriLain,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

async function loadStakeholder(id: string): Promise<StakeholderDto> {
  const row = await getStakeholderById(id);
  if (!row) {
    throw new StakeholderNotFoundError();
  }
  return toDto(row);
}

export async function listStakeholders(
  actor: StakeholderActor,
  query: StakeholderListQuery,
): Promise<StakeholderListResult> {
  assertViewActor(actor);

  const page = query.page ?? 1;
  const [rows, total] = await Promise.all([
    listStakeholderRows({
      search: query.q,
      kategori: query.kategori,
      type: query.type,
      limit: STAKEHOLDER_PAGE_SIZE,
      offset: (page - 1) * STAKEHOLDER_PAGE_SIZE,
    }),
    countStakeholderRows({
      search: query.q,
      kategori: query.kategori,
      type: query.type,
    }),
  ]);

  return {
    items: rows.map(toDto),
    total,
    page,
    page_size: STAKEHOLDER_PAGE_SIZE,
  };
}

export async function getStakeholder(
  actor: StakeholderActor,
  id: string,
): Promise<StakeholderDto> {
  assertViewActor(actor);
  return loadStakeholder(id);
}

export async function createStakeholder(
  actor: StakeholderActor,
  input: CreateStakeholderInput,
): Promise<StakeholderDto> {
  assertManageActor(actor);

  const name = normalizeName(input.name);
  const type = normalizeType(input.type);
  const contactPerson = normalizeContactPerson(input.contact_person);
  const portfolioUrl = normalizePortfolioUrl(input.portfolio_url);
  const kategori = normalizeKategori(input.kategori);
  const kategoriLain = normalizeKategoriLain(kategori, input.kategori_lain);

  const duplicate = await findDuplicateStakeholder({ name });
  if (duplicate) {
    throw new StakeholderConflictError("Stakeholder dengan nama tersebut sudah ada");
  }

  let id: string;
  try {
    id = await insertStakeholder({
      name,
      type,
      contactPerson,
      portfolioUrl,
      kategori,
      kategoriLain,
      createdBy: actor.id,
    });
  } catch (error) {
    mapWriteError(error);
  }

  return loadStakeholder(id);
}

export async function updateStakeholder(
  actor: StakeholderActor,
  id: string,
  input: UpdateStakeholderInput,
): Promise<StakeholderDto> {
  assertManageActor(actor);

  const current = await getStakeholderById(id);
  if (!current) {
    throw new StakeholderNotFoundError();
  }

  const name = normalizeName(input.name);
  const type = normalizeType(input.type);
  const contactPerson = normalizeContactPerson(input.contact_person);
  const portfolioUrl = normalizePortfolioUrl(input.portfolio_url);
  const kategori = normalizeKategori(input.kategori);
  const kategoriLain = normalizeKategoriLain(kategori, input.kategori_lain);

  const duplicate = await findDuplicateStakeholder({
    idToExclude: id,
    name,
  });
  if (duplicate) {
    throw new StakeholderConflictError("Stakeholder dengan nama tersebut sudah ada");
  }

  let updated: StakeholderRow | null;
  try {
    updated = await updateStakeholderById(id, {
      name,
      type,
      contactPerson,
      portfolioUrl,
      kategori,
      kategoriLain,
      updatedBy: actor.id,
    });
  } catch (error) {
    mapWriteError(error);
  }
  if (!updated) {
    throw new StakeholderNotFoundError();
  }

  return toDto(updated);
}

export async function deleteStakeholder(
  actor: StakeholderActor,
  id: string,
): Promise<{ deleted: true; id: string }> {
  assertManageActor(actor);

  const current = await getStakeholderById(id);
  if (!current) {
    throw new StakeholderNotFoundError();
  }

  let deletedId: string | null;
  try {
    deletedId = await deleteStakeholderById(id);
  } catch (error) {
    mapWriteError(error);
  }
  if (!deletedId) {
    throw new StakeholderNotFoundError();
  }

  return { deleted: true, id: deletedId };
}
