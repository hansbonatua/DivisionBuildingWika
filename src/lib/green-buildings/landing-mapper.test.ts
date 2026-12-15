import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_LEVEL_OPTION, LEVEL_OPTIONS } from "@/lib/demo/green-building";
import { toLandingCertificate } from "@/lib/green-buildings/landing-mapper";

describe("green building level options", () => {
  it("keeps the existing options and adds Pratama, Madya, Utama after Certified", () => {
    for (const option of ["Platinum", "Gold", "Silver", "Certified"]) {
      assert.ok(LEVEL_OPTIONS.includes(option), `${option} must stay in LEVEL_OPTIONS`);
    }
    const certifiedIndex = LEVEL_OPTIONS.indexOf("Certified");
    for (const option of ["Pratama", "Madya", "Utama"]) {
      const index = LEVEL_OPTIONS.indexOf(option);
      assert.ok(index > certifiedIndex, `${option} must come after Certified`);
    }
  });

  it("uses Platinum as the default level", () => {
    assert.equal(DEFAULT_LEVEL_OPTION, "Platinum");
    assert.ok(LEVEL_OPTIONS.includes(DEFAULT_LEVEL_OPTION));
  });
});

describe("toLandingCertificate level mapping", () => {
  const base = {
    projectName: "Proyek Contoh",
    imageUrl: "/asset/hero/1.jpg",
    imageAlt: "Sertifikat Proyek Contoh",
    score: 88,
  };

  it("maps a valid item with a level", () => {
    assert.deepEqual(toLandingCertificate({ ...base, level: "Pratama" }), {
      image: "/asset/hero/1.jpg",
      alt: "Sertifikat Proyek Contoh",
      name: "Proyek Contoh",
      level: "Pratama",
      score: 88,
    });
  });

  it("uses an empty level when the field is missing or not a string", () => {
    assert.equal(toLandingCertificate(base)?.level, "");
    assert.equal(toLandingCertificate({ ...base, level: 3 })?.level, "");
    assert.equal(toLandingCertificate({ ...base, level: null })?.level, "");
  });

  it("trims whitespace around the level", () => {
    assert.equal(toLandingCertificate({ ...base, level: " Utama " })?.level, "Utama");
  });

  it("returns null when projectName or imageUrl is missing", () => {
    assert.equal(toLandingCertificate({ ...base, projectName: "", level: "Gold" }), null);
    assert.equal(toLandingCertificate({ ...base, projectName: undefined }), null);
    assert.equal(toLandingCertificate({ ...base, imageUrl: "" }), null);
    assert.equal(toLandingCertificate({ ...base, imageUrl: undefined }), null);
  });

  it("falls back to projectName when imageAlt is empty", () => {
    assert.equal(toLandingCertificate({ ...base, imageAlt: "" })?.alt, "Proyek Contoh");
  });

  it("keeps a finite score and falls back to 0 otherwise", () => {
    assert.equal(toLandingCertificate({ ...base, score: 72 })?.score, 72);
    assert.equal(toLandingCertificate({ ...base, score: "72" })?.score, 0);
    assert.equal(toLandingCertificate({ ...base, score: Number.NaN })?.score, 0);
    assert.equal(toLandingCertificate({ ...base, score: undefined })?.score, 0);
  });
});
