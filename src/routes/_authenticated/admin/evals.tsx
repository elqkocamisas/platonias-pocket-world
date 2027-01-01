import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { MasterPageHeader, MasterShell } from "@/components/master/master-shell";
import { getAccount } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";
import { EVAL_CASES, EVAL_DOCUMENTS, EVAL_THRESHOLDS } from "@/lib/evals/catalog";

export const Route = createFileRoute("/_authenticated/admin/evals")({
  head: () => ({
    meta: [
      { title: "Banco de evaluación · Cuenta Maestra" },
      { name: "description", content: "Banco de evaluación y umbrales de calidad." },
    ],
  }),
  component: AdminEvalsPage,
});

function AdminEvalsPage() {
  const { session, loading } = useAuth();
  const fetchAccount = useServerFn(getAccount);
  const account = useQuery({
    queryKey: ["account"],
    queryFn: () => fetchAccount(),
    enabled: !loading && Boolean(session),
  });

  if (loading || account.isLoading) {
    return <p className="mt-8 font-serif text-muted-foreground">Comprobando permisos…</p>;
  }
  if (!account.data?.isAdmin) {
    return (
      <p className="mt-8 rounded-xl border border-destructive/40 bg-surface p-5 font-serif text-lg text-foreground">
        Tu cuenta no tiene permisos para esta consola.
      </p>
    );
  }

  return (
    <MasterShell active="configuracion">
      <MasterPageHeader
        title="Banco de evaluación"
        description="Casos y umbrales de calidad para revisar el comportamiento del sistema."
        action={
          <Link
            to="/admin"
            search={{ seccion: "configuracion" }}
            className="inline-flex min-h-11 items-center rounded-xl border border-line bg-surface px-4 py-2.5 font-sans text-sm font-semibold text-foreground hover:border-gold/40 hover:text-gold"
          >
            Volver a configuración
          </Link>
        }
      />

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="font-sans text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Temarios
          </dt>
          <dd className="mt-1 font-serif text-2xl text-gold">{EVAL_DOCUMENTS.length}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="font-sans text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Casos
          </dt>
          <dd className="mt-1 font-serif text-2xl text-gold">{EVAL_CASES.length}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="font-sans text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Umbral de concordancia
          </dt>
          <dd className="mt-1 font-serif text-2xl text-gold">
            {Math.round(EVAL_THRESHOLDS.concordance * 100)} %
          </dd>
        </div>
      </dl>

      <div className="mt-8 space-y-4">
        {EVAL_DOCUMENTS.map((document) => (
          <article key={document.id} className="rounded-xl border border-line bg-surface p-5">
            <h3 className="font-serif text-xl text-foreground">{document.title}</h3>
            <p className="mt-1 font-sans text-[11px] font-semibold text-muted-foreground">
              {document.pages} páginas equivalentes · {document.concepts.length} conceptos esperados
              · {document.status.replaceAll("-", " ")}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {document.concepts.map((concept) => (
                <li
                  key={concept.id}
                  className="rounded-full border border-line px-2.5 py-1 font-sans text-[10px] font-semibold text-muted-foreground"
                >
                  {concept.label}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <p className="mt-6 font-sans text-[11px] text-muted-foreground">
        Umbrales: concordancia ≥ {Math.round(EVAL_THRESHOLDS.concordance * 100)} %, citas inventadas
        = {EVAL_THRESHOLDS.inventedCitations}, paráfrasis correctas aceptadas ≥{" "}
        {Math.round(EVAL_THRESHOLDS.correctParaphrasesAccepted * 100)} %.
      </p>
    </MasterShell>
  );
}
