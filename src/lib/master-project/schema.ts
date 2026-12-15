import { z } from "zod";

const nameField = z
  .string()
  .trim()
  .min(1, "Nama Proyek wajib diisi")
  .max(200, "Nama Proyek maksimal 200 karakter");

const locationField = z
  .string()
  .trim()
  .min(1, "Lokasi Proyek wajib diisi")
  .max(200, "Lokasi Proyek maksimal 200 karakter");

const picUserIdField = z.uuid("PIC tidak valid");

// A project has exactly one year (never start_year/end_year). Integer only:
// a decimal or a numeric string is rejected by shape, matching the existing
// contract style where API numbers are real JSON numbers. The PostgreSQL
// CHECK constraint repeats the 2000-2100 bound as the final backstop.
const yearField = z
  .number()
  .int("Tahun harus bilangan bulat")
  .min(2000, "Tahun minimal 2000")
  .max(2100, "Tahun maksimal 2100");

const statusField = z.enum(["finish", "on_progress"], "Status tidak valid");

export type MasterProjectStatus = z.infer<typeof statusField>;

export const createMasterProjectSchema = z
  .object({
    name: nameField,
    location: locationField,
    year: yearField,
    status: statusField.optional().default("finish"),
    picUserId: picUserIdField,
  })
  .strict();

export type CreateMasterProjectInput = z.infer<
  typeof createMasterProjectSchema
>;

export const updateMasterProjectSchema = z
  .object({
    name: nameField.optional(),
    location: locationField.optional(),
    // Year is editable: a mistyped year must be correctable through the normal
    // edit flow rather than requiring a delete/recreate.
    year: yearField.optional(),
    status: statusField.optional(),
    picUserId: picUserIdField.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Body update tidak boleh kosong",
  });

export type UpdateMasterProjectInput = z.infer<
  typeof updateMasterProjectSchema
>;

export const listMasterProjectQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(200, "Pencarian maksimal 200 karakter")
      .optional(),
    year: z.coerce
      .number()
      .int("Tahun harus bilangan bulat")
      .min(2000, "Tahun minimal 2000")
      .max(2100, "Tahun maksimal 2100")
      .optional(),
    status: statusField.optional(),
  })
  .strict();

export type ListMasterProjectQuery = z.infer<
  typeof listMasterProjectQuerySchema
>;
