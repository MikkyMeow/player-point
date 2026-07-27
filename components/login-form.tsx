"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: form.get("username"),
        password: form.get("password"),
      }),
    });
    setBusy(false);
    if (!response.ok) return setError("Неверный логин или пароль");
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label className="label">Логин<input className="input" name="username" autoComplete="username" required /></label>
      <label className="label">Пароль<input className="input" type="password" name="password" autoComplete="current-password" required /></label>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="button" disabled={busy}>{busy ? "Входим…" : "Войти"}</button>
    </form>
  );
}

