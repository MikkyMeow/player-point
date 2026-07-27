import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteAudio } from "@/lib/s3";
import { projectTitleSchema } from "@/lib/validation";

type Context = { params: Promise<{ projectId: string }> };

export async function GET(_: Request, { params }: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const { projectId } = await params;
  const project = await db.project.findUnique({ where: { id: projectId }, include: { track: { include: { sections: { orderBy: { sortOrder: "asc" } } } }, shareLink: true } });
  return project ? NextResponse.json(project) : NextResponse.json({ error: "Не найдено" }, { status: 404 });
}

export async function PATCH(request: Request, { params }: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const { projectId } = await params;
  const body = await request.json();
  const title = projectTitleSchema.safeParse(body.title);
  if (!title.success) return NextResponse.json({ error: "Некорректное название" }, { status: 400 });
  const project = await db.project.update({ where: { id: projectId }, data: { title: title.data, track: { update: { title: title.data } } } });
  return NextResponse.json(project);
}

export async function DELETE(_: Request, { params }: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const { projectId } = await params;
  const project = await db.project.findUnique({ where: { id: projectId }, include: { track: true } });
  if (!project) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  if (project.track?.audioKey) await deleteAudio(project.track.audioKey).catch(() => undefined);
  await db.project.delete({ where: { id: projectId } });
  return NextResponse.json({ ok: true });
}

