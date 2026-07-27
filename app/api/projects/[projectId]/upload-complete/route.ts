import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteAudio } from "@/lib/s3";

const schema = z.object({ key: z.string().startsWith("tracks/"), fileName: z.string().min(1), duration: z.number().positive() });

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Некорректные данные файла" }, { status: 400 });
  const { projectId } = await params;
  const previous = await db.track.findUnique({ where: { projectId } });
  if (!previous) return NextResponse.json({ error: "Проект не найден" }, { status: 404 });
  const track = await db.track.update({
    where: { projectId },
    data: { audioKey: parsed.data.key, fileName: parsed.data.fileName, duration: parsed.data.duration, status: "ready" },
  });
  if (previous.audioKey && previous.audioKey !== parsed.data.key) await deleteAudio(previous.audioKey).catch(() => undefined);
  return NextResponse.json(track);
}

