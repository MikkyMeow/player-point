import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";

const COOKIE_NAME = "playerpoint_session";
const PAYLOAD = "admin";

function signature() {
  return createHmac("sha256", env.SESSION_SECRET).update(PAYLOAD).digest("hex");
}

export function credentialsAreValid(username: string, password: string) {
  const a = Buffer.from(`${username}\0${password}`);
  const b = Buffer.from(`${env.ADMIN_USERNAME}\0${env.ADMIN_PASSWORD}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession() {
  const store = await cookies();
  store.set(COOKIE_NAME, `${PAYLOAD}.${signature()}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NEXT_PUBLIC_APP_URL.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE_NAME)?.value ?? "";
  const expected = `${PAYLOAD}.${signature()}`;
  const a = Buffer.from(value);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/login");
}
