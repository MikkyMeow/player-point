import { z } from "zod";

export const projectTitleSchema = z.string().trim().min(1).max(100);

export const sectionObjectSchema = z.object({
    title: z.string().trim().min(1).max(100),
    startTime: z.number().finite().min(0),
    endTime: z.number().finite().positive().nullable(),
    type: z.enum(["point", "section"]),
    sortOrder: z.number().int().min(0).optional(),
  });

export const sectionInputSchema = sectionObjectSchema
  .superRefine((data, ctx) => {
    if (data.type === "point" && data.endTime !== null) {
      ctx.addIssue({ code: "custom", message: "У точки не может быть конца" });
    }
    if (data.type === "section" && data.endTime === null) {
      ctx.addIssue({ code: "custom", message: "Укажите конец секции" });
    }
    if (data.endTime !== null && data.endTime <= data.startTime) {
      ctx.addIssue({ code: "custom", message: "Конец должен быть позже начала" });
    }
  });

export function isSectionWithinDuration(
  startTime: number,
  endTime: number | null,
  duration: number,
) {
  return (
    startTime >= 0 &&
    startTime < duration &&
    (endTime === null || (endTime > startTime && endTime <= duration))
  );
}
