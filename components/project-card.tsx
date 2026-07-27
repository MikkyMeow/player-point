import Link from "next/link";
import type { Project, ShareLink, Track } from "@prisma/client";

export function ProjectCard({ project }: { project: Project & { track: Track | null; shareLink: ShareLink | null } }) {
  return (
    <article className="card row" style={{ padding: 20, justifyContent: "space-between" }}>
      <div>
        <h2 style={{ margin: "0 0 6px" }}>{project.title}</h2>
        <div className="muted">{project.track?.status === "ready" ? project.track.title : "Аудио ещё не загружено"} · {project.shareLink ? "ссылка активна" : "без ссылки"}</div>
      </div>
      <Link className="button secondary" href={`/projects/${project.id}/edit`}>Открыть</Link>
    </article>
  );
}

