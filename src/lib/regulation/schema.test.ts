import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDocumentSchema,
  createSubKategoriSchema,
  reorderSchema,
  updateDocumentSchema,
} from "@/lib/regulation/schema";
import { buildRegulationBlobPathname } from "@/lib/regulation/storage";

describe("regulation input contracts", () => {
  it("normalizes sub-kategori kode and empty note", () => {
    const parsed = createSubKategoriSchema.parse({
      kode: " pw.01 ",
      nama: " Perencanaan ",
      note: "",
    });
    assert.equal(parsed.kode, "PW.01");
    assert.equal(parsed.nama, "Perencanaan");
    assert.equal(parsed.note, null);
  });

  it("accepts a verified upload payload with a ZIP file", () => {
    const pathname = buildRegulationBlobPathname("paket.zip");
    assert.ok(pathname);
    const parsed = createDocumentSchema.parse({
      kode: "pw.01.01",
      nama: "Paket Pendukung",
      note: null,
      file_name: "paket.zip",
      blob_pathname: pathname,
    });
    assert.equal(parsed.kode, "PW.01.01");
    assert.equal(parsed.file_name, "paket.zip");
  });

  it("rejects unsupported extensions and incomplete file replacement", () => {
    assert.equal(
      createDocumentSchema.safeParse({
        kode: "PW.01",
        nama: "Contoh",
        note: null,
        file_name: "virus.exe",
        blob_pathname:
          "regulation/00000000-0000-4000-8000-000000000000/virus.exe",
      }).success,
      false,
    );
    assert.equal(
      updateDocumentSchema.safeParse({
        file_name: "baru.pdf",
      }).success,
      false,
    );
  });

  it("accepts a link document with an http(s) URL", () => {
    const parsed = createDocumentSchema.parse({
      kode: "pw.01.02",
      nama: "Regulasi Online",
      note: null,
      source_type: "link",
      link_url: "https://example.com/regulasi",
    });
    assert.equal(parsed.source_type, "link");
    assert.equal(parsed.link_url, "https://example.com/regulasi");
  });

  it("rejects a link document without link_url or with a non-http URL", () => {
    assert.equal(
      createDocumentSchema.safeParse({
        kode: "PW.01",
        nama: "Tanpa Link",
        note: null,
        source_type: "link",
      }).success,
      false,
    );
    assert.equal(
      createDocumentSchema.safeParse({
        kode: "PW.01",
        nama: "Link Salah",
        note: null,
        source_type: "link",
        link_url: "ftp://example.com/file",
      }).success,
      false,
    );
  });

  it("rejects a link document that also sends file fields", () => {
    assert.equal(
      createDocumentSchema.safeParse({
        kode: "PW.01",
        nama: "Campur",
        note: null,
        source_type: "link",
        link_url: "https://example.com/file",
        file_name: "panduan.pdf",
        blob_pathname:
          "regulation/00000000-0000-4000-8000-000000000000/panduan.pdf",
      }).success,
      false,
    );
  });

  it("requires a link_url when switching update to link", () => {
    assert.equal(
      updateDocumentSchema.safeParse({ source_type: "link" }).success,
      false,
    );
    assert.equal(
      updateDocumentSchema.safeParse({
        source_type: "link",
        link_url: "https://example.com/regulasi",
      }).success,
      true,
    );
  });

  it("rejects link_url in an upload update and without source_type", () => {
    assert.equal(
      updateDocumentSchema.safeParse({
        source_type: "upload",
        link_url: "https://example.com/regulasi",
      }).success,
      false,
    );
    assert.equal(
      updateDocumentSchema.safeParse({
        link_url: "https://example.com/regulasi",
      }).success,
      false,
    );
  });

  it("requires a complete reorder list with a known parent shape", () => {
    assert.equal(
      reorderSchema.safeParse({
        entity: "sub_kategori",
        parent_id: "prosedur_wika",
        ordered_ids: ["00000000-0000-4000-8000-000000000001"],
      }).success,
      true,
    );
    assert.equal(
      reorderSchema.safeParse({
        entity: "sub_kategori",
        parent_id: "A",
        ordered_ids: ["00000000-0000-4000-8000-000000000001"],
      }).success,
      false,
    );
  });
});
