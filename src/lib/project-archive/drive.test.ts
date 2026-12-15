import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDriveThumbnailUrl,
  extractDriveFileId,
  isGoogleDriveUrl,
} from "@/lib/project-archive/drive";

describe("project archive drive helpers", () => {
  it("accepts only https Google Drive and Docs URLs", () => {
    assert.equal(isGoogleDriveUrl("https://drive.google.com/drive/folders/abc"), true);
    assert.equal(isGoogleDriveUrl("https://docs.google.com/document/d/abc/edit"), true);

    assert.equal(isGoogleDriveUrl("http://drive.google.com/file/d/abc/view"), false);
    assert.equal(isGoogleDriveUrl("https://example.com/file/d/abc"), false);
    assert.equal(isGoogleDriveUrl("https://drive.google.com.evil.com/file/d/abc"), false);
    assert.equal(isGoogleDriveUrl("ftp://drive.google.com/file/d/abc"), false);
    assert.equal(isGoogleDriveUrl("not a url"), false);
    assert.equal(isGoogleDriveUrl(""), false);
  });

  it("extracts file ids from file, open and docs URLs", () => {
    assert.equal(
      extractDriveFileId("https://drive.google.com/file/d/1234abcd_-XYZ/view?usp=sharing"),
      "1234abcd_-XYZ",
    );
    assert.equal(
      extractDriveFileId("https://drive.google.com/file/d/abc123"),
      "abc123",
    );
    assert.equal(
      extractDriveFileId("https://drive.google.com/open?id=openId_123"),
      "openId_123",
    );
    assert.equal(
      extractDriveFileId("https://docs.google.com/document/d/docId123/edit"),
      "docId123",
    );
    assert.equal(
      extractDriveFileId("https://docs.google.com/spreadsheets/d/sheetId123/edit#gid=0"),
      "sheetId123",
    );
    assert.equal(
      extractDriveFileId("https://docs.google.com/presentation/d/slideId123/edit"),
      "slideId123",
    );
  });

  it("returns null when no supported file id is present", () => {
    assert.equal(
      extractDriveFileId("https://drive.google.com/drive/folders/folderId123"),
      null,
    );
    assert.equal(extractDriveFileId("https://drive.google.com/open"), null);
    assert.equal(
      extractDriveFileId("https://drive.google.com/open?id="),
      null,
    );
    assert.equal(
      extractDriveFileId("https://drive.google.com/open?id=bad/id"),
      null,
    );
    assert.equal(
      extractDriveFileId("https://example.com/file/d/abc123/view"),
      null,
    );
    assert.equal(extractDriveFileId("not a url"), null);
  });

  it("builds the thumbnail URL with w800 size", () => {
    assert.equal(
      buildDriveThumbnailUrl("abc123"),
      "https://drive.google.com/thumbnail?id=abc123&sz=w800",
    );
  });
});
