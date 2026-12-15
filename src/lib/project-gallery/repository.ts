import { and, asc, eq, ilike, ne, sql } from "drizzle-orm";
import { getPgDb, type PgDatabase } from "@/lib/pg/client";
import { projectGallery } from "@/lib/pg/schema";

// Server-only persistence for Project Gallery. Business rules (permissions,
// duplicate handling, validation) belong to service.ts. Every query returns
// camelCase rows; the service maps them to the snake_case API DTOs.
// No pagination: the list returns every matching row.

type PgTransaction = Parameters<Parameters<PgDatabase["transaction"]>[0]>[0];
export type ProjectGalleryDb = PgDatabase | PgTransaction;

function dbOrDefault(db?: ProjectGalleryDb): ProjectGalleryDb {
  return db ?? getPgDb();
}

export type ProjectGalleryRow = {
  id: string;
  name: string;
  link: string;
  createdById: string;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ProjectGalleryInsert = {
  name: string;
  link: string;
  createdBy: string;
};

export type ProjectGalleryUpdate = {
  name?: string;
  link?: string;
  updatedBy: string;
};

export type ProjectGalleryListParams = {
  search?: string;
};

const galleryColumns = {
  id: projectGallery.id,
  name: projectGallery.name,
  link: projectGallery.link,
  createdById: projectGallery.createdBy,
  updatedById: projectGallery.updatedBy,
  createdAt: projectGallery.createdAt,
  updatedAt: projectGallery.updatedAt,
};

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function listGalleryRows(
  params: ProjectGalleryListParams = {},
  db: ProjectGalleryDb = dbOrDefault(),
): Promise<ProjectGalleryRow[]> {
  const term = params.search?.trim();
  return db
    .select(galleryColumns)
    .from(projectGallery)
    .where(
      term
        ? ilike(projectGallery.name, `%${escapeLikePattern(term)}%`)
        : undefined,
    )
    .orderBy(asc(projectGallery.name), asc(projectGallery.id));
}

export async function getGalleryById(
  id: string,
  db: ProjectGalleryDb = dbOrDefault(),
): Promise<ProjectGalleryRow | null> {
  const rows = await db
    .select(galleryColumns)
    .from(projectGallery)
    .where(eq(projectGallery.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertGallery(
  data: ProjectGalleryInsert,
  db: ProjectGalleryDb = dbOrDefault(),
): Promise<string> {
  const rows = await db
    .insert(projectGallery)
    .values({ ...data, updatedBy: null })
    .returning({ id: projectGallery.id });
  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create project gallery item");
  }
  return created.id;
}

export async function updateGalleryById(
  id: string,
  data: ProjectGalleryUpdate,
  db: ProjectGalleryDb = dbOrDefault(),
): Promise<ProjectGalleryRow | null> {
  const rows = await db
    .update(projectGallery)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(projectGallery.id, id))
    .returning(galleryColumns);
  return rows[0] ?? null;
}

export async function deleteGalleryById(
  id: string,
  db: ProjectGalleryDb = dbOrDefault(),
): Promise<string | null> {
  const rows = await db
    .delete(projectGallery)
    .where(eq(projectGallery.id, id))
    .returning({ id: projectGallery.id });
  return rows[0]?.id ?? null;
}

/** Case- and whitespace-insensitive duplicate lookup. */
export async function findDuplicateGallery(
  params: { idToExclude?: string; name: string },
  db: ProjectGalleryDb = dbOrDefault(),
): Promise<ProjectGalleryRow | null> {
  const rows = await db
    .select(galleryColumns)
    .from(projectGallery)
    .where(
      and(
        sql`lower(btrim(${projectGallery.name})) = lower(btrim(${params.name}))`,
        params.idToExclude
          ? ne(projectGallery.id, params.idToExclude)
          : undefined,
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}
