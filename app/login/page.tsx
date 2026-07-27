import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Вход" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/dashboard");
  return (
    <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", paddingBlock: 32 }}>
      <section className="card stack" style={{ width: "min(100%, 430px)", padding: 28 }}>
        <div>
          <div className="eyebrow">PlayerPoint</div>
          <h1 style={{ margin: "8px 0 6px", fontSize: 34 }}>Пульт руководителя</h1>
          <p className="muted" style={{ margin: 0 }}>Войдите, чтобы управлять треками и разметкой.</p>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}

