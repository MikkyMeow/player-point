import { describe, expect, it } from "vitest";
import { isSectionWithinDuration, sectionInputSchema } from "@/lib/validation";

describe("section validation", () => {
  it("accepts a valid range", () => {
    expect(isSectionWithinDuration(2, 5, 10)).toBe(true);
  });
  it("rejects empty and overflowing ranges", () => {
    expect(isSectionWithinDuration(2, 2, 10)).toBe(false);
    expect(isSectionWithinDuration(9, 11, 10)).toBe(false);
  });
  it("requires an end for sections", () => {
    expect(sectionInputSchema.safeParse({ title: "Куплет", startTime: 1, endTime: null, type: "section" }).success).toBe(false);
  });
});

