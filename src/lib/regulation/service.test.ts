import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isCompleteReorder,
  toDocumentDto,
  type RegulationDocumentDto,
} from "@/lib/regulation/service";
import type { RegulationDocumentRow } from "@/lib/regulation/repository";

function sampleRow(overrides: Partial<RegulationDocumentRow>): RegulationDocumentRow {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    subKategoriId: "00000000-0000-4000-8000-000000000002",
    kode: "PW.01",
    nama: "Dokumen",
    sortOrder: 10,
    filePathname: "regulation/00000000-0000-4000-8000-000000000000/a.pdf",
    fileName: "a.pdf",
    fileMimeType: "application/pdf",
    fileSizeBytes: 1024,
    sourceType: null,
    linkUrl: null,
    note: null,
    createdById: "u1",
    updatedById: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

const users = new Map([
  ["u1", { id: "u1", name: "Admin" }],
]);

describe("regulation document DTO source fields", () => {
  it("maps legacy upload rows with null source_type", () => {
    const dto: RegulationDocumentDto = toDocumentDto(sampleRow({}), users);
    assert.equal(dto.source_type, null);
    assert.equal(dto.link_url, null);
    assert.equal(dto.file_name, "a.pdf");
  });

  it("maps link rows with null file fields", () => {
    const dto = toDocumentDto(
      sampleRow({
        sourceType: "link",
        linkUrl: "https://example.com/regulasi",
        filePathname: null,
        fileName: null,
        fileMimeType: null,
        fileSizeBytes: null,
      }),
      users,
    );
    assert.equal(dto.source_type, "link");
    assert.equal(dto.link_url, "https://example.com/regulasi");
    assert.equal(dto.file_name, null);
    assert.equal(dto.file_size_bytes, null);
  });
});

describe("regulation reorder completeness", () => {
  it("accepts an exact permutation of all current children", () => {
    assert.equal(
      isCompleteReorder(["a", "b", "c"], ["c", "a", "b"]),
      true,
    );
  });

  it("rejects missing, extra, or duplicate children", () => {
    assert.equal(isCompleteReorder(["a", "b", "c"], ["a", "b"]), false);
    assert.equal(isCompleteReorder(["a", "b"], ["a", "b", "c"]), false);
    assert.equal(isCompleteReorder(["a", "b"], ["a", "a"]), false);
    assert.equal(isCompleteReorder(["a", "b"], ["a", "c"]), false);
  });
});
