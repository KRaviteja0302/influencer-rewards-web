import { describe, expect, it } from "vitest";
import { diffJson } from "@/components/shared/json-diff";
import { INSTAGRAM_PROFILE_REGEX, isValidReelUrl, toCsv } from "./utils";

describe("isValidReelUrl", () => {
  it.each([
    "https://www.instagram.com/reel/Cx12_ab-Z/",
    "https://instagram.com/reel/Cx12ab",
    "https://www.instagram.com/p/ABC123/?igsh=xyz",
    "https://www.instagram.com/reels/ABC123/",
  ])("accepts %s", (url) => expect(isValidReelUrl(url)).toBe(true));

  it.each(["https://www.instagram.com/someuser/", "https://youtube.com/shorts/abc", "instagram.com/reel/abc", "https://evil.com/instagram.com/reel/abc"])(
    "rejects %s",
    (url) => expect(isValidReelUrl(url)).toBe(false),
  );

  it("validates profile URLs", () => {
    expect(INSTAGRAM_PROFILE_REGEX.test("https://www.instagram.com/some.handle/")).toBe(true);
    expect(INSTAGRAM_PROFILE_REGEX.test("https://www.instagram.com/reel/abc/def")).toBe(false);
  });
});

describe("toCsv", () => {
  it("escapes quotes, commas and newlines and neutralises formulas", () => {
    const csv = toCsv(["Name", "Note"], [
      ['He said "hi"', "a,b"],
      ["=SUM(A1)", "line1\nline2"],
      [null, 5],
    ]);
    expect(csv).toBe('Name,Note\r\n"He said ""hi""","a,b"\r\n\'=SUM(A1),"line1\nline2"\r\n,5');
  });
});

describe("diffJson", () => {
  it("reports added, removed and changed fields by path", () => {
    const rows = diffJson({ status: "PENDING", budget: { total: 100 }, gone: 1 }, { status: "APPROVED", budget: { total: 100 }, added: true });
    const byPath = Object.fromEntries(rows.map((r) => [r.path, r.kind]));
    expect(byPath).toEqual({ status: "changed", "budget.total": "same", gone: "removed", added: "added" });
  });
});
