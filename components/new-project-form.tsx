"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function NewProjectForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: form.get("title") }) });
    const data = await response.json();
    if (!response.ok) { setBusy(false); return setError(data.error ?? "Не удалось создать проект"); }
    router.push(`/projects/${data.id}/edit`);
  }
  return <form className="stack" onSubmit={submit}>
    <label className="label">Название<input className="input" name="title" placeholder="Например, Новая программа" autoFocus maxLength={100} required /></label>
    {error && <div className="error">{error}</div>}
    <button className="button" disabled={busy}>{busy ? "Создаём…" : "Создать проект"}</button>
  </form>;
}
