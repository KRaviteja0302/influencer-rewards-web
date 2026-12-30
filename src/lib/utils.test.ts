import { describe, expect, it } from "vitest";
import { diffJson } from "@/components/shared/json-diff";
import { detectPlatform } from "./campaign-platform";
import { INSTAGRAM_PROFILE_REGEX, toCsv } from "./utils";

describe("detectPlatform", () => {
  it.each([
    ["https://www.instagram.com/reel/Cx12_ab-Z/", "INSTAGRAM"],
    ["https://www.instagram.com/p/ABC123/?igsh=xyz", "INSTAGRAM"],
    ["https://youtube.com/shorts/abc", "YOUTUBE"],
    ["https://youtu.be/abc?si=1", "YOUTUBE"],
    ["https://www.facebook.com/share/r/abc/", "FACEBOOK"],
    ["https://maps.app.goo.gl/abc", "GOOGLE_REVIEW"],
    ["https://g.page/r/abc/review", "GOOGLE_REVIEW"],
    ["https://x.com/someone/status/123", "X"],
    ["https://mobile.twitter.com/someone", "X"],
  ])("%s is %s", (url, platform) => expect(detectPlatform(url)).toBe(platform));

  it.each([
    "https://www.instagram.com/someuser/",
    "instagram.com/reel/abc",
    "https://evil.com/instagram.com/reel/abc",
    "https://www.youtube.com/redirect?q=https://evil.com",
    "https://www.google.com/url?q=https://evil.com",
    "https://x.com/i/redirect?url=https://evil.com",
    "https://twitter.com/intent/tweet",
  ])("rejects %s", (url) => expect(detectPlatform(url)).toBeNull());

  it("validates profile URLs", () => {
    expect(
      INSTAGRAM_PROFILE_REGEX.test("https://www.instagram.com/some.handle/"),
    ).toBe(true);
    expect(
      INSTAGRAM_PROFILE_REGEX.test("https://www.instagram.com/reel/abc/def"),
    ).toBe(false);
  });
});

describe("toCsv", () => {
  it("escapes quotes, commas and newlines and neutralises formulas", () => {
    const csv = toCsv(
      ["Name", "Note"],
      [
        ['He said "hi"', "a,b"],
        ["=SUM(A1)", "line1\nline2"],
        [null, 5],
      ],
    );
    expect(csv).toBe(
      'Name,Note\r\n"He said ""hi""","a,b"\r\n\'=SUM(A1),"line1\nline2"\r\n,5',
    );
  });
});

describe("diffJson", () => {
  it("reports added, removed and changed fields by path", () => {
    const rows = diffJson(
      { status: "PENDING", budget: { total: 100 }, gone: 1 },
      { status: "APPROVED", budget: { total: 100 }, added: true },
    );
    const byPath = Object.fromEntries(rows.map((r) => [r.path, r.kind]));
    expect(byPath).toEqual({
      status: "changed",
      "budget.total": "same",
      gone: "removed",
      added: "added",
    });
  });
});

describe("apps added by the admin", () => {
  it("recognises only their websites, never redirects", async () => {
    const { setCustomApps, platformLabel } =
      await import("./campaign-platform");
    setCustomApps([
      { key: "SNAPCHAT", name: "Snapchat", domains: ["snapchat.com"] },
    ]);
    expect(detectPlatform("https://www.snapchat.com/add/me")).toBe("SNAPCHAT");
    expect(
      detectPlatform("https://snapchat.com/a?u=https%3A%2F%2Fevil.com"),
    ).toBeNull();
    expect(detectPlatform("https://snapchat.com/redirect/x")).toBeNull();
    expect(detectPlatform("https://snapchat.com.evil.com/a")).toBeNull();
    expect(platformLabel("SNAPCHAT").label).toBe("Snapchat");
    expect(platformLabel("GONE", "Old app").label).toBe("Old app");
    setCustomApps([]);
  });
});
