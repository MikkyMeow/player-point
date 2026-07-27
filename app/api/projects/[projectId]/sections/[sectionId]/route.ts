import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSectionWithinDuration, sectionObjectSchema } from "@/lib/validation";

type Context = { params: Promise<{ projectId: string; sectionId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const parsed = sectionObjectSchema.partial().safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  const { projectId, sectionId } = await params;
  const track = await db.track.findUnique({ where: { projectId } });
  const current = await db.section.findFirst({ where: { id: sectionId, track: { projectId } } });
  if (!track?.duration || !current) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const start = parsed.data.startTime ?? current.startTime;
  const end = parsed.data.endTime === undefined ? current.endTime : parsed.data.endTime;
  if (!isSectionWithinDuration(start, end, track.duration)) return NextResponse.json({ error: "Некорректный временной диапазон" }, { status: 400 });
  return NextResponse.json(await db.section.update({ where: { id: sectionId }, data: parsed.data }));
}

export async function DELETE(_: Request, { params }: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const { projectId, sectionId } = await params;
  const item = await db.section.findFirst({ where: { id: sectionId, track: { projectId } } });
  if (!item) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  await db.section.delete({ where: { id: sectionId } });
  return NextResponse.json({ ok: true });
}
