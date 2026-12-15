import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createMasterProjectSchema,
  listMasterProjectQuerySchema,
  updateMasterProjectSchema,
} from "@/lib/master-project/schema";

const validCreate = {
  name: "Gedung A",
  location: "Jakarta",
  year: 2026,
  picUserId: "00000000-0000-4000-8000-000000000000",
};

describe("master project schema", () => {
  it("defaults status to finish on create", () => {
    const parsed = createMasterProjectSchema.safeParse(validCreate);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.status, "finish");
    }
  });

  it("accepts on_progress status on create", () => {
    const parsed = createMasterProjectSchema.safeParse({
      ...validCreate,
      status: "on_progress",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.status, "on_progress");
    }
  });

  it("rejects invalid status on create", () => {
    assert.equal(
      createMasterProjectSchema.safeParse({
        ...validCreate,
        status: "done",
      }).success,
      false,
    );
  });

  it("rejects year outside 2000-2100 on create", () => {
    for (const year of [1999, 2101]) {
      assert.equal(
        createMasterProjectSchema.safeParse({ ...validCreate, year }).success,
        false,
        String(year),
      );
    }
    for (const year of [2000, 2026, 2100]) {
      assert.equal(
        createMasterProjectSchema.safeParse({ ...validCreate, year }).success,
        true,
        String(year),
      );
    }
  });

  it("rejects unknown fields on create", () => {
    assert.equal(
      createMasterProjectSchema.safeParse({
        ...validCreate,
        id: "00000000-0000-4000-8000-000000000001",
        createdBy: "00000000-0000-4000-8000-000000000002",
      }).success,
      false,
    );
  });

  it("accepts status-only update and rejects empty or invalid updates", () => {
    const parsed = updateMasterProjectSchema.safeParse({ status: "finish" });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.status, "finish");
    }

    assert.equal(updateMasterProjectSchema.safeParse({}).success, false);
    assert.equal(
      updateMasterProjectSchema.safeParse({ status: "x" }).success,
      false,
    );
  });

  it("validates list query filters", () => {
    assert.equal(listMasterProjectQuerySchema.safeParse({}).success, true);
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ q: "gedung" }).success,
      true,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ year: "2026" }).success,
      true,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ year: "2026" }).data?.year,
      2026,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ year: "1999" }).success,
      false,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ year: "2101" }).success,
      false,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ status: "finish" }).success,
      true,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ status: "x" }).success,
      false,
    );
    assert.equal(
      listMasterProjectQuerySchema.safeParse({ q: "a".repeat(201) }).success,
      false,
    );
  });
});
