import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isMasterProjectStatus,
  statusBadgeClass,
  statusLabel,
} from "@/components/dashboard/master-project/masterProjectStatus";

describe("master project status helpers", () => {
  it("returns the label for known statuses", () => {
    assert.equal(statusLabel("finish"), "Finish");
    assert.equal(statusLabel("on_progress"), "On progress");
  });

  it("uses emerald for finish and amber for on_progress", () => {
    const finishClass = statusBadgeClass("finish");
    assert.match(finishClass, /emerald/);
    assert.match(finishClass, /rounded-full/);

    const onProgressClass = statusBadgeClass("on_progress");
    assert.match(onProgressClass, /amber/);
    assert.match(onProgressClass, /rounded-full/);
  });

  it("falls back safely for unknown values", () => {
    assert.equal(statusLabel("done"), "\u2014");
    assert.equal(statusLabel(""), "\u2014");
    const unknownClass = statusBadgeClass("done");
    assert.equal(typeof unknownClass, "string");
    assert.equal(unknownClass.includes("emerald"), false);
    assert.equal(unknownClass.includes("amber"), false);

    assert.equal(isMasterProjectStatus("finish"), true);
    assert.equal(isMasterProjectStatus("on_progress"), true);
    assert.equal(isMasterProjectStatus("done"), false);
    assert.equal(isMasterProjectStatus(null), false);
  });
});
