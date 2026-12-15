import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ProjectGalleryForbiddenError,
  assertProjectGalleryManageAccess,
  assertProjectGalleryViewAccess,
  canManageProjectGallery,
  canViewProjectGallery,
} from "@/lib/project-gallery/access";

describe("project gallery role matrix", () => {
  it("grants view to every canonical role", () => {
    for (const role of ["Admin", "Head Office", "Management", "Project"]) {
      assert.equal(canViewProjectGallery(role), true, role);
    }
    assert.equal(canViewProjectGallery("Guest"), false);
    assert.equal(canViewProjectGallery(""), false);
  });

  it("grants manage to Admin and Head Office only", () => {
    assert.equal(canManageProjectGallery("Admin"), true);
    assert.equal(canManageProjectGallery("Head Office"), true);
    assert.equal(canManageProjectGallery("Management"), false);
    assert.equal(canManageProjectGallery("Project"), false);
    assert.equal(canManageProjectGallery("Guest"), false);
  });

  it("throws the domain forbidden error from assertions", () => {
    assert.throws(
      () => assertProjectGalleryViewAccess("Guest"),
      ProjectGalleryForbiddenError,
    );
    assert.throws(
      () => assertProjectGalleryManageAccess("Management"),
      ProjectGalleryForbiddenError,
    );
    assert.throws(
      () => assertProjectGalleryManageAccess("Project"),
      ProjectGalleryForbiddenError,
    );
    assert.doesNotThrow(() => assertProjectGalleryViewAccess("Project"));
    assert.doesNotThrow(() => assertProjectGalleryManageAccess("Admin"));
    assert.doesNotThrow(() => assertProjectGalleryManageAccess("Head Office"));
  });
});
