import { createFileRoute, Link } from "@tanstack/react-router";

import { SiteShell } from "@/components/site-shell";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Privacidad · Sistema Lagrange" },
      {
        name: "description",
        content: "Borrador de la política de privacidad de Sistema Lagrange.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">BORRADOR</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Privacidad</h1>
        <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 font-serif text-base text-amber-100">
          Este texto es un borrador pendiente de revisión humana. No debe presentarse como política
          legal definitiva hasta que Alberto lo valide.
        </p>

        <div className="mt-8 space-y-5 font-serif text-base leading-relaxed text-foreground">
          <section>
            <h2 className="font-serif text-2xl">Qué se guarda en tu dispositivo</h2>
            <p className="mt-2 text-muted-foreground">
              Tus fuentes, el índice local, los conceptos, las preguntas y los resúmenes de podcast
              se guardan en el almacenamiento del navegador. La aplicación puede seguir funcionando
              sin conexión para leer y estudiar el material ya descargado.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl">Cuándo se envía texto a un proveedor de IA</h2>
            <p className="mt-2 text-muted-foreground">
              Solo cuando autorizas el envío para un documento concreto y ejecutas una tarea
              semántica o de diálogo guiado. Se envían los tramos necesarios y la pregunta, no el
              documento completo. Al generar un episodio de podcast, se envía la transcripción del
              diálogo guardado que elijas para resumirlo. Si no autorizas el envío o el proveedor no
              está disponible, la aplicación crea un resumen local sin enviar el diálogo.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl">Qué puedes borrar</h2>
            <p className="mt-2 text-muted-foreground">
              Puedes borrar tus datos locales desde{" "}
              <Link to="/sources" className="text-gold underline underline-offset-2">
                Fuentes
              </Link>
              . Los datos enviados al proveedor se borran con la acción de borrado de datos de IA de
              tu cuenta. El proveedor puede conservar registros técnicos según su propia política,
              que se enlaza en el panel de consentimiento.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl">Menores y datos sensibles</h2>
            <p className="mt-2 text-muted-foreground">
              No subas datos personales de terceros ni información sensible que no quieras enviar a
              un proveedor externo. La revisión humana debe completar este apartado antes de la
              publicación definitiva.
            </p>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
