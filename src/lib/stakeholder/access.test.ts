import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  StakeholderForbiddenError,
  assertStakeholderManageAccess,
  assertStakeholderViewAccess,
  canManageStakeholder,
  canViewStakeholder,
} from "@/lib/stakeholder/access";

describe("stakeholder role matrix", () => {
  it("grants view to every canonical role", () => {
    for (const role of ["Admin", "Head Office", "Management", "Project"]) {
      assert.equal(canViewStakeholder(role), true, role);
    }
    assert.equal(canViewStakeholder("Guest"), false);
    assert.equal(canViewStakeholder(""), false);
  });

  it("grants manage to Admin and Head Office only", () => {
    assert.equal(canManageStakeholder("Admin"), true);
    assert.equal(canManageStakeholder("Head Office"), true);
    assert.equal(canManageStakeholder("Management"), false);
    assert.equal(canManageStakeholder("Project"), false);
    assert.equal(canManageStakeholder("Guest"), false);
  });

  it("throws the domain forbidden error from assertions", () => {
    assert.throws(
      () => assertStakeholderViewAccess("Guest"),
      StakeholderForbiddenError,
    );
    assert.throws(
      () => assertStakeholderManageAccess("Management"),
      StakeholderForbiddenError,
    );
    assert.throws(
      () => assertStakeholderManageAccess("Project"),
      StakeholderForbiddenError,
    );
    assert.doesNotThrow(() => assertStakeholderViewAccess("Project"));
    assert.doesNotThrow(() => assertStakeholderManageAccess("Admin"));
    assert.doesNotThrow(() => assertStakeholderManageAccess("Head Office"));
  });
});
