import { and, asc, eq, ilike, ne, sql } from "drizzle-orm";
import { getPgDb, type PgDatabase } from "@/lib/pg/client";
import { stakeholder } from "@/lib/pg/schema";

// Server-only persistence for Stakeholder. Business rules (permissions,
// duplicate handling, validation) belong to service.ts. Every query returns
// camelCase rows; the service maps them to the snake_case API DTOs.

type PgTransaction = Parameters<Parameters<PgDatabase["transaction"]>[0]>[0];
export type StakeholderDb = PgDatabase | PgTransaction;

function dbOrDefault(db?: StakeholderDb): StakeholderDb {
  return db ?? getPgDb();
}

export type StakeholderRow = {
  id: string;
  name: string;
  type: string;
  contactPerson: string;
  portfolioUrl: string;
  kategori: string | null;
  kategoriLain: string | null;
  createdById: string;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type StakeholderInsert = {
  name: string;
  type: string;
  contactPerson: string;
  portfolioUrl: string;
  kategori: string;
  kategoriLain: string | null;
  createdBy: string;
};

export type StakeholderUpdate = {
  name: string;
  type: string;
  contactPerson: string;
  portfolioUrl: string;
  kategori: string;
  kategoriLain: string | null;
  updatedBy: string;
};

export type StakeholderFilterParams = {
  search?: string;
  kategori?: string;
  type?: string;
};

export type StakeholderListParams = StakeholderFilterParams & {
  limit: number;
  offset: number;
};

const stakeholderColumns = {
  id: stakeholder.id,
  name: stakeholder.name,
  type: stakeholder.type,
  contactPerson: stakeholder.contactPerson,
  portfolioUrl: stakeholder.portfolioUrl,
  kategori: stakeholder.kategori,
  kategoriLain: stakeholder.kategoriLain,
  createdById: stakeholder.createdBy,
  updatedById: stakeholder.updatedBy,
  createdAt: stakeholder.createdAt,
  updatedAt: stakeholder.updatedAt,
};

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function stakeholderFilter(params: StakeholderFilterParams) {
  const term = params.search?.trim();
  const conditions = [
    term
      ? ilike(stakeholder.name, `%${escapeLikePattern(term)}%`)
      : undefined,
    params.kategori ? eq(stakeholder.kategori, params.kategori) : undefined,
    params.type ? eq(stakeholder.type, params.type) : undefined,
  ].filter((condition) => condition !== undefined);
  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function listStakeholderRows(
  params: StakeholderListParams,
  db: StakeholderDb = dbOrDefault(),
): Promise<StakeholderRow[]> {
  return db
    .select(stakeholderColumns)
    .from(stakeholder)
    .where(stakeholderFilter(params))
    .orderBy(asc(stakeholder.name), asc(stakeholder.id))
    .limit(params.limit)
    .offset(params.offset);
}

export async function countStakeholderRows(
  params: StakeholderFilterParams,
  db: StakeholderDb = dbOrDefault(),
): Promise<number> {
  const rows = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(stakeholder)
    .where(stakeholderFilter(params));
  return Number(rows[0]?.value ?? 0);
}

export async function getStakeholderById(
  id: string,
  db: StakeholderDb = dbOrDefault(),
): Promise<StakeholderRow | null> {
  const rows = await db
    .select(stakeholderColumns)
    .from(stakeholder)
    .where(eq(stakeholder.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertStakeholder(
  data: StakeholderInsert,
  db: StakeholderDb = dbOrDefault(),
): Promise<string> {
  const rows = await db
    .insert(stakeholder)
    .values({ ...data, updatedBy: null })
    .returning({ id: stakeholder.id });
  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create stakeholder");
  }
  return created.id;
}

export async function updateStakeholderById(
  id: string,
  data: StakeholderUpdate,
  db: StakeholderDb = dbOrDefault(),
): Promise<StakeholderRow | null> {
  const rows = await db
    .update(stakeholder)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(stakeholder.id, id))
    .returning(stakeholderColumns);
  return rows[0] ?? null;
}

export async function deleteStakeholderById(
  id: string,
  db: StakeholderDb = dbOrDefault(),
): Promise<string | null> {
  const rows = await db
    .delete(stakeholder)
    .where(eq(stakeholder.id, id))
    .returning({ id: stakeholder.id });
  return rows[0]?.id ?? null;
}

/** Case- and whitespace-insensitive duplicate lookup by name. */
export async function findDuplicateStakeholder(
  params: { idToExclude?: string; name: string },
  db: StakeholderDb = dbOrDefault(),
): Promise<StakeholderRow | null> {
  const rows = await db
    .select(stakeholderColumns)
    .from(stakeholder)
    .where(
      and(
        sql`lower(btrim(${stakeholder.name})) = lower(btrim(${params.name}))`,
        params.idToExclude
          ? ne(stakeholder.id, params.idToExclude)
          : undefined,
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}
