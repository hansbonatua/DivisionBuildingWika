import { z } from "zod";
import {
  GALLERY_LINK_MAX,
  GALLERY_NAME_MAX,
} from "@/lib/project-gallery/constants";

// Input contracts for Project Gallery. Bodies are snake_case to match the
// public API, while repository/service internals stay camelCase. `.strict()`
// rejects audit fields, ids and any other field the caller may not choose.

const nameField = z
  .string()
  .trim()
  .min(1, "Nama Proyek wajib diisi")
  .max(
    GALLERY_NAME_MAX,
    `Nama Proyek maksimal ${GALLERY_NAME_MAX} karakter`,
  );

const linkField = z
  .string()
  .trim()
  .min(1, "Link wajib diisi")
  .max(GALLERY_LINK_MAX, `Link maksimal ${GALLERY_LINK_MAX} karakter`)
  .refine((value) => /^https:\/\//i.test(value), "Link harus diawali https://");

export const createProjectGallerySchema = z
  .object({
    name: nameField,
    link: linkField,
  })
  .strict();

export type CreateProjectGalleryInput = z.infer<
  typeof createProjectGallerySchema
>;

// PATCH requires every editable field, same as the Project Archive contract.
export const updateProjectGallerySchema = z
  .object({
    name: nameField,
    link: linkField,
  })
  .strict();

export type UpdateProjectGalleryInput = z.infer<
  typeof updateProjectGallerySchema
>;

export const projectGalleryListQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(200, "Pencarian maksimal 200 karakter")
      .optional(),
  })
  .strict();

export type ProjectGalleryListQuery = z.infer<
  typeof projectGalleryListQuerySchema
>;

export const projectGalleryIdParamSchema = z.uuid("ID tidak valid");
