import { NewProjectForm } from "@/components/new-project-form";

export default function NewProjectPage() {
  return (
    <main className="shell" style={{ paddingBlock: 38 }}>
      <section className="card stack" style={{ maxWidth: 600, padding: 28, marginInline: "auto" }}>
        <div><div className="eyebrow">Новый проект</div><h1 style={{ marginBottom: 4 }}>Что репетируем?</h1></div>
        <NewProjectForm />
      </section>
    </main>
  );
}

