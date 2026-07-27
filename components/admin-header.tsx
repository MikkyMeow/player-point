"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export function AdminHeader() {
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }
  return (
    <header style={{ borderBottom: "1px solid var(--line)", background: "rgba(245,243,237,.86)" }}>
      <div className="shell row" style={{ minHeight: 68, justifyContent: "space-between" }}>
        <Link href="/dashboard" style={{ color: "var(--ink)", textDecoration: "none", fontWeight: 900, fontSize: 20 }}>
          Player<span style={{ color: "var(--accent)" }}>Point</span>
        </Link>
        <button className="button secondary" onClick={logout}>Выйти</button>
      </div>
    </header>
  );
}

