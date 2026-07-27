import { describe, expect, it } from "vitest";
import { formatTime } from "@/lib/format";

describe("formatTime", () => {
  it("formats seconds", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(65.9)).toBe("01:05");
  });
  it("handles invalid values safely", () => {
    expect(formatTime(-1)).toBe("00:00");
    expect(formatTime(Number.NaN)).toBe("00:00");
  });
});

