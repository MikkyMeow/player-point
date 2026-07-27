import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { createShareToken } from "@/lib/token";

export async function POST(_: Request, { params }: { params: Promise<{ projectId: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const { projectId } = await params;
  const share = await db.shareLink.upsert({ where: { projectId }, update: { token: createShareToken() }, create: { projectId, token: createShareToken() } });
  return NextResponse.json(share);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ projectId: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const { projectId } = await params;
  await db.shareLink.deleteMany({ where: { projectId } });
  return NextResponse.json({ ok: true });
}

