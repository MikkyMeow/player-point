import Link from "next/link";

export default function NotFound() {
  return <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
    <section className="card" style={{ padding: 32, textAlign: "center" }}>
      <div className="eyebrow">404</div><h1>Здесь ничего нет</h1>
      <p className="muted">Ссылка могла устареть или быть отключена.</p>
      <Link className="button secondary" href="/">На главную</Link>
    </section>
  </main>;
}
