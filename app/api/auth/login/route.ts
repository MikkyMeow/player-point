import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, credentialsAreValid } from "@/lib/auth";

const input = z.object({ username: z.string(), password: z.string() });

export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json());
  if (!parsed.success || !credentialsAreValid(parsed.data.username, parsed.data.password)) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 401 });
  }
  await createSession();
  return NextResponse.json({ ok: true });
}

