import { describe, expect, it } from "vitest";
import { isInAppBrowser } from "./inAppBrowser";

describe("navegador embutido", () => {
  it("detecta Instagram e Facebook", () => {
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 Instagram 300.0.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 13) [FB_IAB/FB4A;FBAV/400.0]")).toBe(true);
  });
  it("não confunde Chrome/Safari", () => {
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36")).toBe(false);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Version/17 Mobile/15E148 Safari/604.1")).toBe(false);
    expect(isInAppBrowser(null)).toBe(false);
  });
});
