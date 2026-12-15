import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PDOC_STATUS_FILTER_OPTIONS,
  pdocStatusBadgeClass,
  pdocStatusLabel,
} from "@/components/dashboard/project-documentation/pdocStatus";

describe("PDOC project status helpers", () => {
  it("returns the label for known statuses and a dash for unknown values", () => {
    assert.equal(pdocStatusLabel("finish"), "Finish");
    assert.equal(pdocStatusLabel("on_progress"), "On progress");
    assert.equal(pdocStatusLabel("done"), "\u2014");
    assert.equal(pdocStatusLabel(""), "\u2014");
  });

  it("uses emerald for finish and amber for on_progress, slate for unknown", () => {
    const finish = pdocStatusBadgeClass("finish");
    assert.match(finish, /emerald/);

    const onProgress = pdocStatusBadgeClass("on_progress");
    assert.match(onProgress, /amber/);

    const unknown = pdocStatusBadgeClass("done");
    assert.match(unknown, /slate/);
  });

  it("exposes three filter options with empty, finish and on_progress values", () => {
    assert.equal(PDOC_STATUS_FILTER_OPTIONS.length, 3);
    assert.deepEqual(
      PDOC_STATUS_FILTER_OPTIONS.map((option) => option.value),
      ["", "finish", "on_progress"],
    );
  });
});
