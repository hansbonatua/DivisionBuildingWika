import { and, asc, desc, eq, ilike, ne, sql } from "drizzle-orm";
import { getPgDb, type PgDatabase } from "@/lib/pg/client";
import { projectArchives } from "@/lib/pg/schema";

// Server-only persistence for Project Archive. Business rules (permissions,
// duplicate handling, validation) belong to service.ts. Every query returns
// camelCase rows; the service maps them to the snake_case API DTOs.

type PgTransaction = Parameters<Parameters<PgDatabase["transaction"]>[0]>[0];
export type ProjectArchiveDb = PgDatabase | PgTransaction;

function dbOrDefault(db?: ProjectArchiveDb): ProjectArchiveDb {
  return db ?? getPgDb();
}

export type ProjectArchiveRow = {
  id: string;
  name: string;
  year: number;
  driveUrl: string;
  createdById: string;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ProjectArchiveInsert = {
  name: string;
  year: number;
  driveUrl: string;
  createdBy: string;
};

export type ProjectArchiveUpdate = {
  name?: string;
  year?: number;
  driveUrl?: string;
  updatedBy: string;
};

export type ProjectArchiveListParams = {
  search?: string;
  year?: number;
  limit: number;
  offset: number;
};

const archiveColumns = {
  id: projectArchives.id,
  name: projectArchives.name,
  year: projectArchives.year,
  driveUrl: projectArchives.driveUrl,
  createdById: projectArchives.createdBy,
  updatedById: projectArchives.updatedBy,
  createdAt: projectArchives.createdAt,
  updatedAt: projectArchives.updatedAt,
};

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function archiveFilter(params: { search?: string; year?: number }) {
  const term = params.search?.trim();
  return and(
    term
      ? ilike(projectArchives.name, `%${escapeLikePattern(term)}%`)
      : undefined,
    params.year !== undefined
      ? eq(projectArchives.year, params.year)
      : undefined,
  );
}

export async function listArchiveRows(
  params: ProjectArchiveListParams,
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<ProjectArchiveRow[]> {
  return db
    .select(archiveColumns)
    .from(projectArchives)
    .where(archiveFilter(params))
    .orderBy(
      desc(projectArchives.year),
      desc(projectArchives.createdAt),
      asc(projectArchives.id),
    )
    .limit(params.limit)
    .offset(params.offset);
}

export async function countArchiveRows(
  params: { search?: string; year?: number },
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<number> {
  const rows = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(projectArchives)
    .where(archiveFilter(params));
  return Number(rows[0]?.value ?? 0);
}

export async function listArchiveYears(
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<number[]> {
  const rows = await db
    .selectDistinct({ year: projectArchives.year })
    .from(projectArchives)
    .orderBy(desc(projectArchives.year));
  return rows.map((row) => row.year);
}

export async function getArchiveById(
  id: string,
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<ProjectArchiveRow | null> {
  const rows = await db
    .select(archiveColumns)
    .from(projectArchives)
    .where(eq(projectArchives.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertArchive(
  data: ProjectArchiveInsert,
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<string> {
  const rows = await db
    .insert(projectArchives)
    .values({ ...data, updatedBy: null })
    .returning({ id: projectArchives.id });
  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create project archive");
  }
  return created.id;
}

export async function updateArchiveById(
  id: string,
  data: ProjectArchiveUpdate,
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<ProjectArchiveRow | null> {
  const rows = await db
    .update(projectArchives)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(projectArchives.id, id))
    .returning(archiveColumns);
  return rows[0] ?? null;
}

export async function deleteArchiveById(
  id: string,
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<string | null> {
  const rows = await db
    .delete(projectArchives)
    .where(eq(projectArchives.id, id))
    .returning({ id: projectArchives.id });
  return rows[0]?.id ?? null;
}

/** Case- and whitespace-insensitive duplicate lookup for one year. */
export async function findDuplicateArchive(
  params: { idToExclude?: string; name: string; year: number },
  db: ProjectArchiveDb = dbOrDefault(),
): Promise<ProjectArchiveRow | null> {
  const rows = await db
    .select(archiveColumns)
    .from(projectArchives)
    .where(
      and(
        eq(projectArchives.year, params.year),
        sql`lower(btrim(${projectArchives.name})) = lower(btrim(${params.name}))`,
        params.idToExclude
          ? ne(projectArchives.id, params.idToExclude)
          : undefined,
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}
