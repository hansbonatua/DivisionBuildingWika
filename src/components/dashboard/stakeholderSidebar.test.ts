import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { getSidebarVisibility } from "@/components/dashboard/DashboardSidebar";

// Sidebar regression for the Stakeholder item. Exercises the pure navigation
// model instead of a DOM, like the Gallery sidebar test.

const STAKEHOLDER_HREF = "/dashboard/stakeholder";

describe("Stakeholder sidebar item", () => {
  it("resolves the page route file", () => {
    const page = path.join(
      process.cwd(),
      "src",
      "app",
      "dashboard",
      "stakeholder",
      "page.tsx",
    );
    assert.equal(existsSync(page), true);
  });

  it("is visible to every canonical role and hidden for Guest", () => {
    for (const role of ["Admin", "Head Office", "Management", "Project"]) {
      const visibility = getSidebarVisibility(role, false);
      assert.equal(visibility.showStakeholder, true, role);
      assert.equal(visibility.showCoreEnterprise, true, role);
    }
    const guest = getSidebarVisibility("Guest", false);
    assert.equal(guest.showStakeholder, false);
  });

  it("keeps the href and single-user icon in the source", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(
      path.join(process.cwd(), "src", "components", "dashboard", "DashboardSidebar.tsx"),
      "utf8",
    );
    assert.ok(source.includes(`href: "${STAKEHOLDER_HREF}"`));
    assert.ok(source.includes("const stakeholderMenu"));
    assert.ok(source.includes('aria-label="Stakeholder"'));
    // Single-user icon: exactly one user circle, not the multi-user group icon.
    assert.ok(
      source.includes('<circle cx="12" cy="7" r="4" />'),
      "single-user circle must exist",
    );
  });
});
