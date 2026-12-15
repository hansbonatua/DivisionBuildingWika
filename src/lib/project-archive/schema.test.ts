import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createProjectArchiveSchema,
  projectArchiveIdParamSchema,
  projectArchiveListQuerySchema,
  updateProjectArchiveSchema,
} from "@/lib/project-archive/schema";

const validInput = {
  name: "Arsip Gedung A",
  year: 2024,
  drive_url: "https://drive.google.com/drive/folders/abc123",
};

describe("project archive schema", () => {
  it("accepts valid create and update payloads", () => {
    const created = createProjectArchiveSchema.safeParse(validInput);
    assert.equal(created.success, true);
    if (created.success) {
      assert.equal(created.data.name, "Arsip Gedung A");
      assert.equal(created.data.year, 2024);
    }

    const updated = updateProjectArchiveSchema.safeParse({
      name: "  Arsip Gedung B  ",
      year: "2025",
      drive_url: "https://docs.google.com/document/d/doc123/edit",
    });
    assert.equal(updated.success, true);
    if (updated.success) {
      assert.equal(updated.data.name, "Arsip Gedung B");
      assert.equal(updated.data.year, 2025);
    }
  });

  it("rejects invalid names", () => {
    for (const name of ["", "   ", "x".repeat(201)]) {
      assert.equal(
        createProjectArchiveSchema.safeParse({ ...validInput, name }).success,
        false,
        JSON.stringify(name),
      );
    }
  });

  it("rejects years outside 2000-2100 and non-integers", () => {
    for (const year of [1999, 2101, 2024.5, "abc"]) {
      assert.equal(
        createProjectArchiveSchema.safeParse({ ...validInput, year }).success,
        false,
        String(year),
      );
    }
    for (const year of [2000, 2100]) {
      assert.equal(
        createProjectArchiveSchema.safeParse({ ...validInput, year }).success,
        true,
        String(year),
      );
    }
  });

  it("rejects non-Google-Drive, insecure and non-URL links", () => {
    const invalidUrls = [
      "http://drive.google.com/drive/folders/abc123",
      "https://example.com/drive/folders/abc123",
      "https://drive.google.com.evil.com/drive/folders/abc123",
      "not a url",
      "",
      `https://drive.google.com/${"a".repeat(2000)}`,
    ];
    for (const drive_url of invalidUrls) {
      assert.equal(
        createProjectArchiveSchema.safeParse({ ...validInput, drive_url })
          .success,
        false,
        drive_url.slice(0, 60),
      );
    }
  });

  it("rejects unknown fields and missing fields", () => {
    assert.equal(
      createProjectArchiveSchema.safeParse({
        ...validInput,
        thumbnail_url: "https://drive.google.com/thumbnail?id=abc",
      }).success,
      false,
    );
    assert.equal(
      updateProjectArchiveSchema.safeParse({
        ...validInput,
        created_by: "user-1",
      }).success,
      false,
    );
    assert.equal(
      updateProjectArchiveSchema.safeParse({
        name: "Arsip Gedung A",
        year: 2024,
      }).success,
      false,
    );
  });

  it("validates list queries and id params", () => {
    assert.equal(
      projectArchiveListQuerySchema.safeParse({
        q: "gedung",
        year: "2024",
        page: "2",
      }).success,
      true,
    );
    assert.equal(
      projectArchiveListQuerySchema.safeParse({ page: "0" }).success,
      false,
    );
    assert.equal(
      projectArchiveListQuerySchema.safeParse({ year: "1999" }).success,
      false,
    );
    assert.equal(
      projectArchiveListQuerySchema.safeParse({ q: "x".repeat(201) }).success,
      false,
    );

    assert.equal(
      projectArchiveIdParamSchema.safeParse(
        "00000000-0000-4000-8000-000000000000",
      ).success,
      true,
    );
    assert.equal(projectArchiveIdParamSchema.safeParse("not-a-uuid").success, false);
  });
});
