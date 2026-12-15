import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { templateFormListQuerySchema } from "@/lib/template-form/schema";

describe("template form list query schema", () => {
  it("accepts an empty query", () => {
    const parsed = templateFormListQuerySchema.safeParse({});
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.q, undefined);
    }
  });

  it("accepts a search term", () => {
    const parsed = templateFormListQuerySchema.safeParse({ q: "gedung" });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.q, "gedung");
    }
  });

  it("trims whitespace around the search term", () => {
    const parsed = templateFormListQuerySchema.safeParse({ q: " gedung " });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.q, "gedung");
    }
  });

  it("accepts an empty string", () => {
    const parsed = templateFormListQuerySchema.safeParse({ q: "" });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.q, "");
    }
  });

  it("rejects a search term longer than 200 characters", () => {
    assert.equal(
      templateFormListQuerySchema.safeParse({ q: "a".repeat(201) }).success,
      false,
    );
  });

  it("rejects unknown fields", () => {
    assert.equal(
      templateFormListQuerySchema.safeParse({ page: "1" }).success,
      false,
    );
  });

  it("rejects a non-string search term", () => {
    assert.equal(
      templateFormListQuerySchema.safeParse({ q: 123 }).success,
      false,
    );
  });
});
