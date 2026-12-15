import assert from "node:assert/strict";
import test from "node:test";
import {
  getInitialSidebarAccordionState,
  getSidebarVisibility,
  isProjectArchivePath,
  projectArchiveMenu,
} from "./DashboardSidebar";

// Regression guards for the Project Archive sidebar entry. The accordion and
// its Control Archive item are the navigation surface of the module, so a
// broken href or visibility rule hides the whole feature.

test("isProjectArchivePath matches only the Project Archive namespace", () => {
  assert.equal(isProjectArchivePath("/dashboard/project-archive"), true);
  assert.equal(isProjectArchivePath("/dashboard/project-archive/archive"), true);
  assert.equal(isProjectArchivePath("/dashboard/project-archive/control"), true);
  assert.equal(isProjectArchivePath("/dashboard/project-archive/other/abc"), true);
  assert.equal(isProjectArchivePath("/dashboard/project-archive-other"), false);
  assert.equal(isProjectArchivePath("/dashboard/learning"), false);
  assert.equal(isProjectArchivePath("/dashboard"), false);
});

test("projectArchiveMenu exposes Archive and Control Archive", () => {
  assert.deepEqual(
    projectArchiveMenu.map((item) => ({ label: item.label, href: item.href })),
    [
      {
        label: "Archive",
        href: "/dashboard/project-archive/archive",
      },
      {
        label: "Control Archive",
        href: "/dashboard/project-archive/control",
      },
    ],
  );
});

test("showProjectArchive follows PROJECT_ARCHIVE_VIEW for every role", () => {
  for (const role of ["Admin", "Head Office", "Management", "Project"]) {
    const visibility = getSidebarVisibility(role, false);
    assert.equal(visibility.showProjectArchive, true, role);
    assert.equal(visibility.showCoreEnterprise, true, role);
  }
  assert.equal(getSidebarVisibility("Staff", false).showProjectArchive, false);
  assert.equal(getSidebarVisibility("Guest", false).showProjectArchive, false);
  assert.equal(getSidebarVisibility(undefined, false).showProjectArchive, false);
});

test("showProjectArchiveManage is true for Admin and Head Office only", () => {
  assert.equal(getSidebarVisibility("Admin", false).showProjectArchiveManage, true);
  assert.equal(
    getSidebarVisibility("Head Office", false).showProjectArchiveManage,
    true,
  );
  assert.equal(
    getSidebarVisibility("Management", false).showProjectArchiveManage,
    false,
  );
  assert.equal(
    getSidebarVisibility("Project", false).showProjectArchiveManage,
    false,
  );
  assert.equal(getSidebarVisibility("Staff", false).showProjectArchiveManage, false);
});

test("the Project Archive accordion starts open only on its own routes", () => {
  for (const pathname of [
    "/dashboard/project-archive",
    "/dashboard/project-archive/archive",
    "/dashboard/project-archive/control",
  ]) {
    assert.equal(
      getInitialSidebarAccordionState(pathname).projectArchiveOpen,
      true,
      pathname,
    );
  }
  assert.equal(
    getInitialSidebarAccordionState("/dashboard/learning").projectArchiveOpen,
    false,
  );
  assert.equal(
    getInitialSidebarAccordionState("/dashboard").projectArchiveOpen,
    false,
  );
  assert.equal(
    getInitialSidebarAccordionState("/dashboard/project-archive-other")
      .projectArchiveOpen,
    false,
  );
});
