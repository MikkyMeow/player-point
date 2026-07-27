import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PublicPlayer } from "@/components/public-player";

async function getShare(token: string) {
  return db.shareLink.findUnique({
    where: { token },
    include: { project: { include: { track: { include: { sections: { orderBy: { sortOrder: "asc" } } } } } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ shareToken: string }> }): Promise<Metadata> {
  const share = await getShare((await params).shareToken);
  return share ? { title: share.project.title, description: "Трек и разметка для репетиции", openGraph: { title: `${share.project.title} — PlayerPoint`, description: "Открыть трек для репетиции", type: "music.song" } } : { title: "Ссылка не найдена" };
}

export default async function SharePage({ params }: { params: Promise<{ shareToken: string }> }) {
  const { shareToken } = await params;
  const share = await getShare(shareToken);
  const track = share?.project.track;
  if (!share || !track || track.status !== "ready" || !track.duration) notFound();
  return (
    <main className="shell stack" style={{ maxWidth: 760, paddingBlock: 24, paddingBottom: 110 }}>
      <header>
        <div className="eyebrow">PlayerPoint · репетиция</div>
        <h1 style={{ margin: "7px 0 5px", fontSize: "clamp(30px, 7vw, 48px)" }}>{share.project.title}</h1>
        <p className="muted" style={{ margin: 0 }}>{track.title}</p>
      </header>
      <PublicPlayer
        audioUrl={`/api/public/${shareToken}/audio`}
        duration={track.duration}
        sections={track.sections}
        storageKey={`rehearsal-player:${shareToken}:track`}
      />
    </main>
  );
}

