import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createStakeholderSchema,
  stakeholderIdParamSchema,
  stakeholderListQuerySchema,
  updateStakeholderSchema,
} from "@/lib/stakeholder/schema";

const validInput = {
  name: "PT Contoh Jaya",
  type: "Konsultan",
  contact_person: "Budi — WA 0812xxxx",
  portfolio_url: "https://example.com/portfolio",
  kategori: "Struktur",
};

describe("stakeholder schema", () => {
  it("accepts valid create and update payloads", () => {
    const created = createStakeholderSchema.safeParse(validInput);
    assert.equal(created.success, true);
    if (created.success) {
      assert.equal(created.data.name, "PT Contoh Jaya");
      assert.equal(created.data.type, "Konsultan");
      assert.equal(created.data.kategori, "Struktur");
    }

    const updated = updateStakeholderSchema.safeParse({
      name: "  Nama Baru  ",
      type: "BIM Modeller",
      contact_person: "  Sari  ",
      portfolio_url: "http://example.com/p",
      kategori: "MEP",
    });
    assert.equal(updated.success, true);
    if (updated.success) {
      assert.equal(updated.data.name, "Nama Baru");
      assert.equal(updated.data.type, "BIM Modeller");
      assert.equal(updated.data.contact_person, "Sari");
      assert.equal(updated.data.kategori, "MEP");
    }

    for (const type of ["Tenaga Ahli", "Konsultan", "BIM Modeller"]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, type }).success,
        true,
        type,
      );
    }
  });

  it("accepts all five categories and requires kategori_lain only for Other", () => {
    for (const kategori of ["Struktur", "MEP", "Arsitektur", "Geotech"]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, kategori }).success,
        true,
        kategori,
      );
    }
    assert.equal(
      createStakeholderSchema.safeParse({ ...validInput, kategori: "Other" })
        .success,
      false,
    );
    const other = createStakeholderSchema.safeParse({
      ...validInput,
      kategori: "Other",
      kategori_lain: "  Sipil  ",
    });
    assert.equal(other.success, true);
    if (other.success) {
      assert.equal(other.data.kategori_lain, "Sipil");
    }
    assert.equal(
      createStakeholderSchema.safeParse({
        ...validInput,
        kategori: "Other",
        kategori_lain: "   ",
      }).success,
      false,
    );
    assert.equal(
      createStakeholderSchema.safeParse({
        ...validInput,
        kategori: "Other",
        kategori_lain: "x".repeat(201),
      }).success,
      false,
    );
    // Non-Other must not carry kategori_lain.
    assert.equal(
      createStakeholderSchema.safeParse({
        ...validInput,
        kategori: "Struktur",
        kategori_lain: "Sipil",
      }).success,
      false,
    );
    assert.equal(
      createStakeholderSchema.safeParse({
        ...validInput,
        kategori: "Struktur",
        kategori_lain: null,
      }).success,
      true,
    );
  });

  it("requires kategori on create and update and rejects invalid kategori", () => {
    const { kategori: _kategori, ...withoutKategori } = validInput;
    void _kategori;
    assert.equal(
      createStakeholderSchema.safeParse(withoutKategori).success,
      false,
    );
    assert.equal(
      updateStakeholderSchema.safeParse(withoutKategori).success,
      false,
    );
    for (const kategori of ["", "struktur", "Sipil", "Other "]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, kategori }).success,
        false,
        JSON.stringify(kategori),
      );
    }
  });

  it("rejects invalid names", () => {
    for (const name of ["", "   ", "x".repeat(201)]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, name }).success,
        false,
        JSON.stringify(name),
      );
    }
  });

  it("rejects invalid types", () => {
    for (const type of ["", "Kontraktor", "konsultan", "Tenaga Ahli "]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, type }).success,
        false,
        JSON.stringify(type),
      );
    }
  });

  it("rejects invalid contact person", () => {
    for (const contact_person of ["", "   ", "x".repeat(5001)]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, contact_person })
          .success,
        false,
        JSON.stringify(contact_person).slice(0, 40),
      );
    }
  });

  it("accepts 5000-character contact person and keeps internal newlines", () => {
    const multiline = "Budi — WA 0812\nSari — WA 0813\n  Indent baris";
    const parsed = createStakeholderSchema.safeParse({
      ...validInput,
      contact_person: `  ${multiline}  `,
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.contact_person, multiline);
    }
    assert.equal(
      createStakeholderSchema.safeParse({
        ...validInput,
        contact_person: "x".repeat(5000),
      }).success,
      true,
    );
  });

  it("accepts http/https and rejects other portfolio URLs", () => {
    for (const portfolio_url of [
      "http://example.com",
      "https://example.com/a/b",
    ]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, portfolio_url })
          .success,
        true,
        portfolio_url,
      );
    }
    for (const portfolio_url of [
      "",
      "example.com",
      "ftp://example.com",
      "javascript:alert(1)",
      "https://example.com/" + "a".repeat(2000),
    ]) {
      assert.equal(
        createStakeholderSchema.safeParse({ ...validInput, portfolio_url })
          .success,
        false,
        portfolio_url.slice(0, 40),
      );
    }
  });

  it("rejects unknown and missing fields", () => {
    assert.equal(
      createStakeholderSchema.safeParse({
        ...validInput,
        created_by: "user-1",
      }).success,
      false,
    );
    assert.equal(
      updateStakeholderSchema.safeParse({ ...validInput, id: "x" }).success,
      false,
    );
    assert.equal(
      updateStakeholderSchema.safeParse({
        name: "Nama",
        type: "Konsultan",
        contact_person: "Budi",
      }).success,
      false,
    );
  });

  it("validates list queries and id params", () => {
    assert.equal(
      stakeholderListQuerySchema.safeParse({ q: "budi", page: "2" }).success,
      true,
    );
    assert.equal(stakeholderListQuerySchema.safeParse({}).success, true);
    assert.equal(
      stakeholderListQuerySchema.safeParse({ q: "" }).success,
      true,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({
        q: "budi",
        kategori: "Other",
        type: "Konsultan",
        page: "2",
      }).success,
      true,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({ kategori: "Sipil" }).success,
      false,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({ type: "Kontraktor" }).success,
      false,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({ q: "x".repeat(201) }).success,
      false,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({ page: "0" }).success,
      false,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({ page: "1.5" }).success,
      false,
    );
    assert.equal(
      stakeholderListQuerySchema.safeParse({ sort: "name" }).success,
      false,
    );

    assert.equal(
      stakeholderIdParamSchema.safeParse(
        "00000000-0000-4000-8000-000000000000",
      ).success,
      true,
    );
    assert.equal(stakeholderIdParamSchema.safeParse("not-a-uuid").success, false);
  });
});
