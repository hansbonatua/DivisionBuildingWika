import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

// Regression test for the BIM Monitoring button and iframe page.
// String/file checks only, like the existing sidebar tests.

function readProjectFile(...segments: string[]): string {
  return readFileSync(path.join(process.cwd(), ...segments), "utf8");
}

const MONITORING_PAGE = [
  "src",
  "app",
  "dashboard",
  "engineering-database",
  "bim",
  "monitoring",
  "page.tsx",
];

describe("BIM Monitoring page and button", () => {
  it("resolves the monitoring page route file", () => {
    assert.equal(existsSync(path.join(process.cwd(), ...MONITORING_PAGE)), true);
  });

  it("page renders the iframe with Monitoring BIM and the shared URL", () => {
    const source = readProjectFile(...MONITORING_PAGE);
    assert.ok(source.includes("Monitoring BIM"));
    assert.ok(source.includes("BIM_MONITORING_URL"));
    assert.ok(source.includes("referrerPolicy"));
    assert.ok(source.includes('loading="lazy"'));
    assert.ok(source.includes("h-[80vh]"));
  });

  it("monitoring constant holds the exact Google Sheets URL", () => {
    const source = readProjectFile(
      "src",
      "lib",
      "engineering-database",
      "monitoring.ts",
    );
    assert.ok(source.includes("docs.google.com/spreadsheets"));
    assert.ok(source.includes("gid=711672352"));
    assert.ok(source.includes("export const BIM_MONITORING_URL"));
  });

  it("BIM category page shows the Monitoring link", () => {
    const source = readProjectFile(
      "src",
      "components",
      "dashboard",
      "engineering-database",
      "EngineeringDatabaseCategoryPage.tsx",
    );
    assert.ok(source.includes(">Monitoring<"));
    assert.ok(source.includes("/dashboard/engineering-database/bim/monitoring"));
  });
});
