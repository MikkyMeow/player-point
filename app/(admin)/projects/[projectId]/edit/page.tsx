import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProjectEditor } from "@/components/project-editor";

export default async function EditProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { track: { include: { sections: { orderBy: { sortOrder: "asc" } } } }, shareLink: true },
  });
  if (!project?.track) notFound();
  const initialProject = { ...project, track: project.track };
  return <main className="shell" style={{ paddingBlock: 28 }}><ProjectEditor initialProject={initialProject} /></main>;
}
