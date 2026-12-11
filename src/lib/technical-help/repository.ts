import { asc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPgDb } from "@/lib/pg/client";
import { technicalHelpLinks, users } from "@/lib/pg/schema";

// Technical Help data access. Pure SQL: no HTTP, no permissions, no business
// rules (those live in the service).
//
// `created_by`/`updated_by` are resolved to a display name in the same query so
// the UI never needs a second request. Both joins are LEFT joins: `created_by`
// always resolves, `updated_by` may be NULL and may become NULL again if the
// updater's account is deleted.

export type TechnicalHelpLinkRow = {
  id: string;
  name: string;
  url: string;
  sortOrder: number;
  createdBy: string;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  updatedByName: string | null;
};

// `users` is referenced twice, so the updater join needs its own alias.
const updater = alias(users, "technical_help_links_updater");

function baseQuery() {
  return getPgDb()
    .select({
      id: technicalHelpLinks.id,
      name: technicalHelpLinks.name,
      url: technicalHelpLinks.url,
      sortOrder: technicalHelpLinks.sortOrder,
      createdBy: technicalHelpLinks.createdBy,
      updatedBy: technicalHelpLinks.updatedBy,
      createdAt: technicalHelpLinks.createdAt,
      updatedAt: technicalHelpLinks.updatedAt,
      updaterName: updater.name,
    })
    .from(technicalHelpLinks)
    .leftJoin(updater, eq(technicalHelpLinks.updatedBy, updater.id));
}

export async function listRows(): Promise<TechnicalHelpLinkRow[]> {
  const rows = await baseQuery().orderBy(
    asc(technicalHelpLinks.sortOrder),
    asc(technicalHelpLinks.createdAt),
    asc(technicalHelpLinks.id),
  );
  return rows.map(({ updaterName, ...rest }) => ({
    ...rest,
    updatedByName: updaterName ?? null,
  }));
}

export async function findRowById(id: string): Promise<TechnicalHelpLinkRow | null> {
  const rows = await baseQuery().where(eq(technicalHelpLinks.id, id)).limit(1);
  const row = rows[0];
  if (!row) {
    return null;
  }
  const { updaterName, ...rest } = row;
  return { ...rest, updatedByName: updaterName ?? null };
}

export async function insertRow(data: {
  name: string;
  url: string;
  sortOrder: number;
  actorId: string;
}): Promise<string> {
  const rows = await getPgDb()
    .insert(technicalHelpLinks)
    .values({
      name: data.name,
      url: data.url,
      sortOrder: data.sortOrder,
      createdBy: data.actorId,
      // A brand-new link has never been edited: the bubble shows the author as
      // "last updated by", which the service resolves from created_by.
      updatedBy: null,
    })
    .returning({ id: technicalHelpLinks.id });

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create technical help link");
  }
  return created.id;
}

export async function updateRow(
  id: string,
  data: { name: string; url: string; actorId: string },
): Promise<boolean> {
  const rows = await getPgDb()
    .update(technicalHelpLinks)
    .set({
      name: data.name,
      url: data.url,
      updatedBy: data.actorId,
      // clock_timestamp() (not now()) so a second edit inside the same
      // transaction still moves the timestamp, matching knowledge_entries.
      updatedAt: sql`clock_timestamp()`,
    })
    .where(eq(technicalHelpLinks.id, id))
    .returning({ id: technicalHelpLinks.id });
  return rows.length > 0;
}

export async function deleteRow(id: string): Promise<boolean> {
  const rows = await getPgDb()
    .delete(technicalHelpLinks)
    .where(eq(technicalHelpLinks.id, id))
    .returning({ id: technicalHelpLinks.id });
  return rows.length > 0;
}

/** Names are unique case/whitespace-insensitively; the index enforces it. */
export async function nameExists(name: string, excludeId?: string): Promise<boolean> {
  const rows = await getPgDb()
    .select({ id: technicalHelpLinks.id })
    .from(technicalHelpLinks)
    .where(sql`lower(btrim(${technicalHelpLinks.name})) = lower(btrim(${name}))`)
    .limit(2);
  return rows.some((row) => row.id !== excludeId);
}
