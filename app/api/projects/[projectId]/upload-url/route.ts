import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { signedUploadUrl } from "@/lib/s3";

const allowed = new Set(["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/webm"]);
const schema = z.object({ fileName: z.string().min(1), contentType: z.string(), size: z.number().positive() });

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success || !allowed.has(parsed.data.contentType)) return NextResponse.json({ error: "Этот формат аудио не поддерживается" }, { status: 400 });
  if (parsed.data.size > env.MAX_AUDIO_SIZE_MB * 1024 * 1024) return NextResponse.json({ error: `Файл больше ${env.MAX_AUDIO_SIZE_MB} МБ` }, { status: 400 });
  const { projectId } = await params;
  const track = await db.track.findUnique({ where: { projectId } });
  if (!track) return NextResponse.json({ error: "Проект не найден" }, { status: 404 });
  const extension = parsed.data.fileName.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") ?? "audio";
  const key = `tracks/${projectId}/${randomUUID()}.${extension}`;
  const url = await signedUploadUrl(key, parsed.data.contentType);
  return NextResponse.json({ url, key });
}

