import { describe, expect, it } from "vitest";
import { createShareToken } from "@/lib/token";

describe("share token", () => {
  it("is long and unique", () => {
    const first = createShareToken();
    const second = createShareToken();
    expect(first.length).toBeGreaterThanOrEqual(40);
    expect(first).not.toBe(second);
  });
});

