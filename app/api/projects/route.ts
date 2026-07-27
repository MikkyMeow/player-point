import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { projectTitleSchema } from "@/lib/validation";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  return NextResponse.json(await db.project.findMany({ include: { track: true, shareLink: true } }));
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const body = await request.json();
  const title = projectTitleSchema.safeParse(body.title);
  if (!title.success) return NextResponse.json({ error: "Введите название проекта" }, { status: 400 });
  const project = await db.project.create({
    data: { title: title.data, track: { create: { title: title.data, status: "empty" } } },
  });
  return NextResponse.json(project, { status: 201 });
}

