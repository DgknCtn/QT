import { describe, expect, it } from "vitest";
import {
  SCREENSHOT_MAX_BYTES, newScreenshotPath, ownScreenshotPath, screenshotFileError, toScreenshotPath,
} from "./screenshots";

const PUBLIC = "https://x.supabase.co/storage/v1/object/public/screenshots/";

describe("toScreenshotPath", () => {
  it("reads both the stored path and the legacy public URL", () => {
    expect(toScreenshotPath("u-1/123.png")).toBe("u-1/123.png");
    expect(toScreenshotPath(PUBLIC + "u-1/123.png")).toBe("u-1/123.png");
    expect(toScreenshotPath(PUBLIC + "u-1/123.png?download=1")).toBe("u-1/123.png");
  });

  it.each(["", "123.png", "u-1/../u-2/1.png", "u-1/a/b.png", "javascript:alert(1)", "https://evil.example/u-1/1.png",
    "https://x.supabase.co/storage/v1/object/public/other/u-1/1.png"])("refuses %j", (value) => {
    expect(toScreenshotPath(value)).toBeNull();
  });
});

it("does not mistake a longer user id for the owner", () => {
  expect(ownScreenshotPath("u-12/1.png", "u-1")).toBeNull();
  expect(ownScreenshotPath("u-1/1.png", "u-1")).toBe("u-1/1.png");
});

it("accepts only small PNG, JPEG and WebP files", () => {
  expect(screenshotFileError({ type: "image/png", size: 1 })).toBeNull();
  expect(screenshotFileError({ type: "image/svg+xml", size: 1 })).toContain("PNG");
  expect(screenshotFileError({ type: "image/png", size: SCREENSHOT_MAX_BYTES + 1 })).toContain("10 MB");
});

it("generates unguessable names in the user's folder that read back as owned", () => {
  const a = newScreenshotPath("u-1", "image/jpeg");
  expect(a).toMatch(/^u-1\/[0-9a-f-]{36}\.jpg$/);
  expect(a).not.toBe(newScreenshotPath("u-1", "image/jpeg"));
  expect(ownScreenshotPath(a, "u-1")).toBe(a);
});
