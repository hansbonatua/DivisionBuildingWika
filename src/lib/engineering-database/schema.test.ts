import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { engineeringDatabaseListQuerySchema } from "@/lib/engineering-database/schema";

// Pure contract tests for the Engineering Database list query schema.
// The route normalizes empty query strings to undefined before parsing, so
// project_year "" is deliberately not asserted here.

function parse(overrides: Record<string, unknown> = {}) {
  return engineeringDatabaseListQuerySchema.safeParse({
    category: "BIM",
    ...overrides,
  });
}

describe("engineeringDatabaseListQuerySchema", () => {
  it("accepts a canonical category and omits project_year", () => {
    const result = parse();
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.category, "BIM");
      assert.equal(result.data.project_year, undefined);
      assert.equal(result.data.q, undefined);
    }
  });

  it("rejects an unknown or empty category", () => {
    assert.equal(parse({ category: "UNKNOWN" }).success, false);
    assert.equal(parse({ category: "" }).success, false);
  });

  it("coerces a four-digit project_year string to a number", () => {
    const result = parse({ project_year: "2026" });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.project_year, 2026);
    }
  });

  it("accepts boundary years 2000 and 2100", () => {
    assert.equal(parse({ project_year: "2000" }).success, true);
    assert.equal(parse({ project_year: "2100" }).success, true);
    assert.equal(parse({ project_year: 2026 }).success, true);
  });

  it("rejects out-of-range years", () => {
    assert.equal(parse({ project_year: "1999" }).success, false);
    assert.equal(parse({ project_year: "2101" }).success, false);
  });

  it("rejects non-numeric and non-integer years", () => {
    assert.equal(parse({ project_year: "abc" }).success, false);
    assert.equal(parse({ project_year: "2026.5" }).success, false);
  });

  it("accepts q up to 200 characters and rejects longer values", () => {
    assert.equal(parse({ q: "proyek" }).success, true);
    assert.equal(parse({ q: "a".repeat(200) }).success, true);
    assert.equal(parse({ q: "a".repeat(201) }).success, false);
  });

  it("ignores unknown query fields (schema is not strict)", () => {
    assert.equal(parse({ unexpected: "value" }).success, true);
  });
});
