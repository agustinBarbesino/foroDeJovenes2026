import { InscripcionForm } from "@/components/inscripcion-form";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Foro de Jóvenes 2026</h1>
        <p className="text-muted-foreground">
          Completá tus datos para que aparezcan las propuestas, elegí solo tres.
        </p>
      </header>
      <InscripcionForm />
    </main>
  );
}
