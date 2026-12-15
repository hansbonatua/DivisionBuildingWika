import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  getSidebarVisibility,
  isProjectDocumentationPath,
  projectDocumentationSubmenu,
} from "@/components/dashboard/DashboardSidebar";

// Sidebar regression for the Gallery Project submenu (PDOC). Exercises the
// pure navigation model instead of a DOM, like the PDOC sidebar test.

const GALLERY_HREF = "/dashboard/project-documentation/gallery";

describe("Gallery Project sidebar submenu", () => {
  it("is listed under Project Documentation with the canonical href", () => {
    const item = projectDocumentationSubmenu.find(
      (entry) => entry.label === "Gallery Project",
    );
    assert.ok(item, "Gallery Project submenu item must exist");
    assert.equal(item.href, GALLERY_HREF);
  });

  it("sits after Summary Report", () => {
    const labels = projectDocumentationSubmenu.map((entry) => entry.label);
    const galleryIndex = labels.indexOf("Gallery Project");
    const summaryIndex = labels.indexOf("Summary Report");
    assert.equal(galleryIndex > summaryIndex, true);
    assert.equal(galleryIndex, summaryIndex + 1);
  });

  it("matches the PDOC path guard and resolves the page route file", () => {
    assert.equal(isProjectDocumentationPath(GALLERY_HREF), true);
    const page = path.join(
      process.cwd(),
      "src",
      "app",
      "dashboard",
      "project-documentation",
      "gallery",
      "page.tsx",
    );
    assert.equal(existsSync(page), true);
  });
});

describe("Gallery Project sidebar visibility", () => {
  it("keeps the PDOC accordion visible to all four canonical roles", () => {
    for (const role of ["Admin", "Head Office", "Management", "Project"]) {
      assert.equal(
        getSidebarVisibility(role, false).showProjectDocumentation,
        true,
        role,
      );
    }
  });
});
