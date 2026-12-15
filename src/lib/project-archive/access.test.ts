import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ProjectArchiveForbiddenError,
  assertProjectArchiveManageAccess,
  assertProjectArchiveViewAccess,
  canManageProjectArchive,
  canViewProjectArchive,
} from "@/lib/project-archive/access";

describe("project archive role matrix", () => {
  it("grants view to every canonical role", () => {
    for (const role of ["Admin", "Head Office", "Management", "Project"]) {
      assert.equal(canViewProjectArchive(role), true, role);
    }
    assert.equal(canViewProjectArchive("Guest"), false);
    assert.equal(canViewProjectArchive(""), false);
  });

  it("grants manage to Admin and Head Office only", () => {
    assert.equal(canManageProjectArchive("Admin"), true);
    assert.equal(canManageProjectArchive("Head Office"), true);
    assert.equal(canManageProjectArchive("Management"), false);
    assert.equal(canManageProjectArchive("Project"), false);
    assert.equal(canManageProjectArchive("Guest"), false);
  });

  it("throws the domain forbidden error from assertions", () => {
    assert.throws(
      () => assertProjectArchiveViewAccess("Guest"),
      ProjectArchiveForbiddenError,
    );
    assert.throws(
      () => assertProjectArchiveManageAccess("Management"),
      ProjectArchiveForbiddenError,
    );
    assert.throws(
      () => assertProjectArchiveManageAccess("Project"),
      ProjectArchiveForbiddenError,
    );
    assert.doesNotThrow(() => assertProjectArchiveViewAccess("Project"));
    assert.doesNotThrow(() => assertProjectArchiveManageAccess("Admin"));
    assert.doesNotThrow(() => assertProjectArchiveManageAccess("Head Office"));
  });
});
