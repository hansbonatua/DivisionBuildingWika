import { z } from "zod";
import {
  ARCHIVE_MAX_YEAR,
  ARCHIVE_MIN_YEAR,
} from "@/lib/project-archive/constants";
import { isGoogleDriveUrl } from "@/lib/project-archive/drive";

// Input contracts for Project Archive. Bodies are snake_case to match the
// public API, while repository/service internals stay camelCase. `.strict()`
// rejects audit fields, ids and any other field the caller may not choose.

const nameField = z
  .string()
  .trim()
  .min(1, "Nama arsip wajib diisi")
  .max(200, "Nama arsip maksimal 200 karakter");

const yearField = z.coerce
  .number("Tahun harus berupa angka")
  .int("Tahun harus berupa bilangan bulat")
  .min(ARCHIVE_MIN_YEAR, `Tahun minimal ${ARCHIVE_MIN_YEAR}`)
  .max(ARCHIVE_MAX_YEAR, `Tahun maksimal ${ARCHIVE_MAX_YEAR}`);

const driveUrlField = z
  .string()
  .trim()
  .min(1, "URL Google Drive wajib diisi")
  .max(2000, "URL Google Drive maksimal 2.000 karakter")
  .refine(
    isGoogleDriveUrl,
    "URL harus berupa tautan https://drive.google.com atau https://docs.google.com",
  );

export const createProjectArchiveSchema = z
  .object({
    name: nameField,
    year: yearField,
    drive_url: driveUrlField,
  })
  .strict();

export type CreateProjectArchiveInput = z.infer<
  typeof createProjectArchiveSchema
>;

// PATCH requires every editable field, same as the BLC update contract.
export const updateProjectArchiveSchema = z
  .object({
    name: nameField,
    year: yearField,
    drive_url: driveUrlField,
  })
  .strict();

export type UpdateProjectArchiveInput = z.infer<
  typeof updateProjectArchiveSchema
>;

export const projectArchiveListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(200, "Pencarian maksimal 200 karakter")
    .optional(),
  year: yearField.optional(),
  page: z.coerce
    .number("Halaman harus berupa angka")
    .int("Halaman harus berupa bilangan bulat")
    .min(1, "Halaman minimal 1")
    .optional(),
});

export type ProjectArchiveListQuery = z.infer<
  typeof projectArchiveListQuerySchema
>;

export const projectArchiveIdParamSchema = z.uuid("ID tidak valid");
