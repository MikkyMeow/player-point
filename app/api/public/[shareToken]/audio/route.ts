import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { streamAudio } from "@/lib/s3";

export async function GET(request: Request, { params }: { params: Promise<{ shareToken: string }> }) {
  const { shareToken } = await params;
  const share = await db.shareLink.findUnique({ where: { token: shareToken }, include: { project: { include: { track: true } } } });
  if (!share?.project.track?.audioKey) return NextResponse.json({ error: "Аудио не найдено" }, { status: 404 });
  return streamAudio(share.project.track.audioKey, request);
}
