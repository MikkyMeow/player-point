import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSectionWithinDuration, sectionInputSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const parsed = sectionInputSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  const { projectId } = await params;
  const track = await db.track.findUnique({ where: { projectId }, include: { _count: { select: { sections: true } } } });
  if (!track?.duration) return NextResponse.json({ error: "Сначала загрузите аудио" }, { status: 400 });
  if (!isSectionWithinDuration(parsed.data.startTime, parsed.data.endTime, track.duration)) return NextResponse.json({ error: "Время выходит за границы трека" }, { status: 400 });
  const section = await db.section.create({ data: { ...parsed.data, sortOrder: parsed.data.sortOrder ?? track._count.sections, trackId: track.id } });
  return NextResponse.json(section, { status: 201 });
}

