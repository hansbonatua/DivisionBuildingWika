import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createProjectGallerySchema,
  projectGalleryIdParamSchema,
  projectGalleryListQuerySchema,
  updateProjectGallerySchema,
} from "@/lib/project-gallery/schema";

const validInput = {
  name: "Proyek Gedung A",
  link: "https://drive.google.com/drive/folders/abc123",
};

describe("project gallery schema", () => {
  it("accepts valid create and update payloads", () => {
    const created = createProjectGallerySchema.safeParse(validInput);
    assert.equal(created.success, true);
    if (created.success) {
      assert.equal(created.data.name, "Proyek Gedung A");
      assert.equal(created.data.link, validInput.link);
    }

    const updated = updateProjectGallerySchema.safeParse({
      name: "  Proyek Gedung B  ",
      link: "  https://example.com/gallery  ",
    });
    assert.equal(updated.success, true);
    if (updated.success) {
      assert.equal(updated.data.name, "Proyek Gedung B");
      assert.equal(updated.data.link, "https://example.com/gallery");
    }
  });

  it("rejects empty or overlong names", () => {
    for (const name of ["", "   ", "x".repeat(201)]) {
      assert.equal(
        createProjectGallerySchema.safeParse({ ...validInput, name }).success,
        false,
        JSON.stringify(name),
      );
      assert.equal(
        updateProjectGallerySchema.safeParse({ ...validInput, name }).success,
        false,
        JSON.stringify(name),
      );
    }
  });

  it("rejects non-https, empty and overlong links", () => {
    const invalidLinks = [
      "http://example.com/gallery",
      "ftp://example.com/gallery",
      "example.com/gallery",
      "",
      `https://example.com/${"a".repeat(2000)}`,
    ];
    for (const link of invalidLinks) {
      assert.equal(
        createProjectGallerySchema.safeParse({ ...validInput, link }).success,
        false,
        link.slice(0, 60),
      );
      assert.equal(
        updateProjectGallerySchema.safeParse({ ...validInput, link }).success,
        false,
        link.slice(0, 60),
      );
    }
  });

  it("rejects unknown fields and missing fields", () => {
    assert.equal(
      createProjectGallerySchema.safeParse({
        ...validInput,
        created_by: "user-1",
      }).success,
      false,
    );
    assert.equal(
      updateProjectGallerySchema.safeParse({
        ...validInput,
        id: "00000000-0000-4000-8000-000000000000",
      }).success,
      false,
    );
    assert.equal(
      updateProjectGallerySchema.safeParse({ name: "Proyek Gedung A" }).success,
      false,
    );
    assert.equal(
      createProjectGallerySchema.safeParse({ name: "Proyek Gedung A" }).success,
      false,
    );
  });

  it("validates list queries and id params", () => {
    assert.equal(
      projectGalleryListQuerySchema.safeParse({ q: "gedung" }).success,
      true,
    );
    assert.equal(
      projectGalleryListQuerySchema.safeParse({ q: "   " }).success,
      true,
    );
    assert.equal(projectGalleryListQuerySchema.safeParse({}).success, true);
    assert.equal(
      projectGalleryListQuerySchema.safeParse({ q: "x".repeat(201) }).success,
      false,
    );
    assert.equal(
      projectGalleryListQuerySchema.safeParse({ page: "1" }).success,
      false,
    );

    assert.equal(
      projectGalleryIdParamSchema.safeParse(
        "00000000-0000-4000-8000-000000000000",
      ).success,
      true,
    );
    assert.equal(projectGalleryIdParamSchema.safeParse("not-a-uuid").success, false);
  });
});
