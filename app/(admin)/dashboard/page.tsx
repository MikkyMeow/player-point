import Link from "next/link";
import { db } from "@/lib/db";
import { ProjectCard } from "@/components/project-card";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const projects = await db.project.findMany({
    include: { track: true, shareLink: true },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <main className="shell stack" style={{ paddingBlock: 38 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div><div className="eyebrow">Проекты</div><h1 style={{ margin: "6px 0 0", fontSize: 36 }}>Репетиции</h1></div>
        <Link className="button" href="/projects/new">Новый проект</Link>
      </div>
      {projects.length === 0 ? (
        <section className="card" style={{ padding: 36, textAlign: "center" }}>
          <h2>Пока здесь тихо</h2><p className="muted">Создайте первый проект и загрузите трек.</p>
        </section>
      ) : (
        <div className="stack">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
      )}
    </main>
  );
}
