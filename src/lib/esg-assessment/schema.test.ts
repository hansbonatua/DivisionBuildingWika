import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { patchProjectEsgMonthSchema } from "@/lib/esg-assessment/schema";

describe("ESG month status input contract", () => {
  it("accepts Complete, Half, BAST 1, and null", () => {
    for (const status of ["Complete", "Half", "BAST 1", null]) {
      const parsed = patchProjectEsgMonthSchema.safeParse({ status });
      assert.equal(parsed.success, true, JSON.stringify(status));
      if (parsed.success) {
        assert.equal(parsed.data.status, status);
      }
    }
  });

  it("rejects wrong casing, missing space, extra whitespace, and other values", () => {
    for (const status of [
      "Bast 1",
      "bast 1",
      "BAST1",
      "Complete ",
      " Half",
      "BAST 2",
      "",
    ]) {
      assert.equal(
        patchProjectEsgMonthSchema.safeParse({ status }).success,
        false,
        JSON.stringify(status),
      );
    }
  });

  it("rejects unknown fields", () => {
    assert.equal(
      patchProjectEsgMonthSchema.safeParse({
        status: "BAST 1",
        month: 1,
      }).success,
      false,
    );
  });
});
