import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getAccount } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";
import { EVAL_CASES, EVAL_DOCUMENTS, EVAL_THRESHOLDS } from "@/lib/evals/catalog";

export const Route = createFileRoute("/_authenticated/admin/evals")({
  head: () => ({
    meta: [
      { title: "Evals · Administración · Sistema Lagrange" },
      { name: "description", content: "Banco de evaluación y umbrales del Sistema Lagrange." },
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
        Tu cuenta no tiene permisos de administración.
      </p>
    );
  }

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Evaluación</p>
          <h2 className="mt-2 font-serif text-3xl text-foreground">Banco de evals</h2>
        </div>
        <Link to="/admin" className="font-mono text-xs text-muted-foreground hover:text-foreground">
          Volver a administración
        </Link>
      </div>

      <p className="mt-3 max-w-3xl font-serif text-base leading-relaxed text-muted-foreground">
        Los temarios y casos son <strong>borradores pendientes de validación humana</strong>. La
        ejecución real se hace en el servidor con <code>npm run eval</code>; el resultado se archiva
        en <code>docs/evals/</code>.
      </p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">Temarios</dt>
          <dd className="mt-1 font-serif text-2xl text-gold">{EVAL_DOCUMENTS.length}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">Casos</dt>
          <dd className="mt-1 font-serif text-2xl text-gold">{EVAL_CASES.length}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">Umbral de concordancia</dt>
          <dd className="mt-1 font-serif text-2xl text-gold">
            {Math.round(EVAL_THRESHOLDS.concordance * 100)} %
          </dd>
        </div>
      </dl>

      <div className="mt-8 space-y-4">
        {EVAL_DOCUMENTS.map((document) => (
          <article key={document.id} className="rounded-xl border border-line bg-surface p-5">
            <h3 className="font-serif text-xl text-foreground">{document.title}</h3>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {document.pages} páginas equivalentes · {document.concepts.length} conceptos esperados ·{" "}
              {document.status.replaceAll("-", " ")}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {document.concepts.map((concept) => (
                <li
                  key={concept.id}
                  className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] text-muted-foreground"
                >
                  {concept.label}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <p className="mt-6 font-mono text-[11px] leading-relaxed text-muted-foreground">
        Umbrales: concordancia ≥ {Math.round(EVAL_THRESHOLDS.concordance * 100)} %, citas inventadas ={" "}
        {EVAL_THRESHOLDS.inventedCitations}, paráfrasis correctas aceptadas ≥{" "}
        {Math.round(EVAL_THRESHOLDS.correctParaphrasesAccepted * 100)} %.
      </p>
    </section>
  );
}
