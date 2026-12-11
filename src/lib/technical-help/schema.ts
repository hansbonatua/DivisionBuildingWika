import { z } from "zod";

// Technical Help input contract.
//
// Strict by design, matching @/lib/organization-structure/schema: every
// server-owned column (id, createdBy, updatedBy, timestamps) is REJECTED by
// `.strict()` instead of being silently stripped, so a client cannot attempt to
// set an actor or a timestamp and believe it worked.
//
// The URL is HTTPS-only in three layers: here, in the CHECK constraint on the
// table, and (for rendering) by the fact that a validator failure never lets the
// value reach the database. The value ends up in an anchor `href`, so a
// `javascript:` or `data:` URL must never be accepted.
const httpsUrl = z
  .string()
  .trim()
  .min(1, "Link bantuan wajib diisi")
  .max(2000, "Link bantuan terlalu panjang")
  .refine((value) => value.startsWith("https://"), {
    message: "Link bantuan harus diawali https://",
  })
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" && parsed.hostname.length > 0;
      } catch {
        return false;
      }
    },
    { message: "Link bantuan bukan URL yang valid" },
  );

const helpName = z
  .string()
  .trim()
  .min(1, "Nama bantuan wajib diisi")
  .max(80, "Nama bantuan maksimal 80 karakter");

// One write contract for create and edit: the dialog always submits both fields,
// so a partial update would only add branching without a use case.
export const technicalHelpLinkWriteSchema = z
  .object({
    name: helpName,
    url: httpsUrl,
  })
  .strict();

export type TechnicalHelpLinkInput = z.infer<typeof technicalHelpLinkWriteSchema>;
