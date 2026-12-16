import { z } from "zod";
import { STAKEHOLDER_TYPES } from "@/lib/stakeholder/constants";

// Input contracts for Stakeholder. Bodies are snake_case to match the public
// API, while repository/service internals stay camelCase. `.strict()` rejects
// audit fields, ids and any other field the caller may not choose.

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const nameField = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(200, "Nama maksimal 200 karakter");

const typeField = z.enum(STAKEHOLDER_TYPES, "Jenis tidak valid");

const contactPersonField = z
  .string()
  .trim()
  .min(1, "Contact person wajib diisi")
  .max(500, "Contact person maksimal 500 karakter");

const portfolioUrlField = z
  .string()
  .trim()
  .min(1, "Portofolio wajib diisi")
  .max(2000, "Portofolio maksimal 2000 karakter")
  .refine(isHttpUrl, "Portofolio harus diawali http:// atau https://");

export const createStakeholderSchema = z
  .object({
    name: nameField,
    type: typeField,
    contact_person: contactPersonField,
    portfolio_url: portfolioUrlField,
  })
  .strict();

export type CreateStakeholderInput = z.infer<
  typeof createStakeholderSchema
>;

// PATCH requires every editable field, same as Project Archive.
export const updateStakeholderSchema = z
  .object({
    name: nameField,
    type: typeField,
    contact_person: contactPersonField,
    portfolio_url: portfolioUrlField,
  })
  .strict();

export type UpdateStakeholderInput = z.infer<
  typeof updateStakeholderSchema
>;

export const stakeholderListQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(200, "Pencarian maksimal 200 karakter")
      .optional(),
    page: z.coerce
      .number("Halaman harus berupa angka")
      .int("Halaman harus berupa bilangan bulat")
      .min(1, "Halaman minimal 1")
      .optional(),
  })
  .strict();

export type StakeholderListQuery = z.infer<
  typeof stakeholderListQuerySchema
>;

export const stakeholderIdParamSchema = z.uuid("ID tidak valid");
