import test from "node:test";
import assert from "node:assert/strict";
import {
  previewFileTypeFromFileName,
  previewWatermarkText,
} from "./file-type";

test("previewFileTypeFromFileName — PDF", () => {
  assert.equal(previewFileTypeFromFileName("dokumen.pdf"), "pdf");
  assert.equal(previewFileTypeFromFileName("DOKUMEN.PDF"), "pdf");
});

test("previewFileTypeFromFileName — gambar", () => {
  for (const name of ["a.png", "a.jpg", "a.jpeg", "a.webp", "a.gif"]) {
    assert.equal(previewFileTypeFromFileName(name), "image", name);
  }
});

test("previewFileTypeFromFileName — Word", () => {
  assert.equal(previewFileTypeFromFileName("form.docx"), "word");
  assert.equal(previewFileTypeFromFileName("form.doc"), "unsupported");
});

test("previewFileTypeFromFileName — Excel", () => {
  assert.equal(previewFileTypeFromFileName("data.xls"), "excel");
  assert.equal(previewFileTypeFromFileName("data.xlsx"), "excel");
});

test("previewFileTypeFromFileName — PowerPoint", () => {
  assert.equal(previewFileTypeFromFileName("materi.pptx"), "ppt");
  // Legacy .ppt is a CFB file and cannot be parsed by @web-ppt/core.
  assert.equal(previewFileTypeFromFileName("materi.ppt"), "unsupported");
});

test("previewFileTypeFromFileName — tidak didukung", () => {
  assert.equal(previewFileTypeFromFileName("arsip.zip"), "unsupported");
  assert.equal(previewFileTypeFromFileName("catatan.txt"), "unsupported");
  assert.equal(previewFileTypeFromFileName(""), "unsupported");
  assert.equal(previewFileTypeFromFileName(null), "unsupported");
  assert.equal(previewFileTypeFromFileName(undefined), "unsupported");
});

test("previewWatermarkText — NIP", () => {
  assert.equal(previewWatermarkText("12345"), "NIP: 12345");
  assert.equal(previewWatermarkText("  "), "NIP: -");
});
