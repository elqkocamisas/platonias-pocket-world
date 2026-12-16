import { createFileRoute } from "@tanstack/react-router";

import { SiteShell } from "@/components/site-shell";

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Términos · Sistema Lagrange" },
      { name: "description", content: "Borrador de los términos de uso de Sistema Lagrange." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">BORRADOR</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Términos de uso</h1>
        <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 font-serif text-base text-amber-100">
          Este texto es un borrador pendiente de revisión humana. No debe presentarse como términos
          legales definitivos hasta que Alberto lo valide.
        </p>

        <div className="mt-8 space-y-5 font-serif text-base leading-relaxed text-foreground">
          <section>
            <h2 className="font-serif text-2xl">Qué es Lagrange</h2>
            <p className="mt-2 text-muted-foreground">
              Una herramienta de estudio y conversación filosófica. No sustituye asesoramiento
              profesional, médico, legal ni psicológico. Las respuestas de un modelo de lenguaje
              pueden ser incompletas o equivocadas y deben contrastarse con las fuentes.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl">Tus fuentes</h2>
            <p className="mt-2 text-muted-foreground">
              Solo debes subir materiales sobre los que tengas derecho a trabajar. Las citas y
              conceptos extraídos son ayudas de lectura; la responsabilidad de verificar el texto
              original sigue siendo tuya.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl">Uso razonable</h2>
            <p className="mt-2 text-muted-foreground">
              No uses la aplicación para acosar, suplantar, vulnerar derechos de terceros ni eludir
              los límites de uso del proveedor de IA. El servicio puede pausar el procesamiento
              cuando se alcanza el límite diario.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl">Cambios y disponibilidad</h2>
            <p className="mt-2 text-muted-foreground">
              La aplicación es un proyecto en evolución. Puede cambiar, pausarse o dejar de estar
              disponible. La revisión humana debe completar este apartado antes de la publicación
              definitiva.
            </p>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
