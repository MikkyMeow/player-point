import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { streamAudio } from "@/lib/s3";

export async function GET(request: Request, { params }: { params: Promise<{ trackId: string }> }) {
  const { trackId } = await params;
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const track = await db.track.findUnique({ where: { id: trackId } });
  if (!track?.audioKey) return NextResponse.json({ error: "Аудио не найдено" }, { status: 404 });
  return streamAudio(track.audioKey, request);
}
