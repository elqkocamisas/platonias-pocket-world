import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpenCheck,
  Building2,
  ChevronDown,
  HelpCircle,
  MessagesSquare,
  ShieldCheck,
  Tags,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { AdminAcademy } from "@/components/admin-academy";
import { AdminDialogues } from "@/components/admin-dialogues";
import { AdminDisciplines } from "@/components/admin-disciplines";
import { AdminQuestions } from "@/components/admin-questions";
import { AdminUsers } from "@/components/admin-users";
import { PlatformAdminCenters, PlatformAuditQueue } from "@/components/platform/admin-platform";
import { SiteShell } from "@/components/site-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/workspace/state-panel";
import { getAccount } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";

const PRIMARY_SECTIONS: readonly {
  id: "auditoria" | "centros";
  label: string;
  detail: string;
  Icon: LucideIcon;
}[] = [
  {
    id: "auditoria",
    label: "Cola de revisión",
    detail: "Fuentes que esperan aprobación",
    Icon: ShieldCheck,
  },
  {
    id: "centros",
    label: "Centros",
    detail: "Crea centros y asigna personas",
    Icon: Building2,
  },
];

const TOOL_SECTIONS: readonly {
  id: "users" | "academy" | "questions" | "disciplines" | "dialogues";
  label: string;
  Icon: LucideIcon;
}[] = [
  { id: "users", label: "Tutorados y tutores", Icon: UsersRound },
  { id: "academy", label: "Progreso de tutorados", Icon: BookOpenCheck },
  { id: "questions", label: "Preguntas", Icon: HelpCircle },
  { id: "disciplines", label: "Disciplinas", Icon: Tags },
  { id: "dialogues", label: "Diálogos", Icon: MessagesSquare },
];

const SECTION_IDS = [
  "auditoria",
  "centros",
  "users",
  "academy",
  "questions",
  "disciplines",
  "dialogues",
] as const;

type Section = (typeof SECTION_IDS)[number];

const SEARCH_SCHEMA = z.object({ seccion: z.enum(SECTION_IDS).optional() });

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: SEARCH_SCHEMA,
  head: () => ({
    meta: [
      { title: "Administración · Lagrange Academia" },
      {
        name: "description",
        content: "Revisa fuentes, organiza centros y acompaña a tus tutorados.",
      },
      { property: "og:title", content: "Administración · Lagrange Academia" },
      { property: "og:description", content: "Panel privado de administración." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { session, loading } = useAuth();
  const fetchAccount = useServerFn(getAccount);
  const { seccion } = Route.useSearch();
  const [section, setSection] = useState<Section>(seccion ?? "auditoria");
  const account = useQuery({
    queryKey: ["account"],
    queryFn: () => fetchAccount(),
    enabled: !loading && Boolean(session),
  });

  useEffect(() => {
    if (seccion) setSection(seccion);
  }, [seccion]);

  const isTool = TOOL_SECTIONS.some((item) => item.id === section);

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Administración</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">Revisa y organiza</h1>
        <p className="mt-2 max-w-2xl font-serif text-base leading-relaxed text-muted-foreground">
          Aprueba las fuentes que esperan revisión y mantén los centros al día. Las herramientas de
          seguimiento están en un segundo plano.
        </p>
      </section>

      {account.isLoading ? (
        <LoadingState className="mt-6" label="Comprobando permisos…" rows={2} />
      ) : account.error ? (
        <ErrorState
          className="mt-6"
          title="No se pudo comprobar tu acceso"
          description={account.error.message}
          onRetry={() => void account.refetch()}
        />
      ) : account.data && !account.data.isAdmin ? (
        <EmptyState
          className="mt-6"
          icon={ShieldCheck}
          title="No tienes acceso a Administración"
          description="Pide a un administrador que revise tu rol. Mientras tanto, puedes seguir estudiando."
          action={
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90"
            >
              Volver al inicio
            </Link>
          }
        />
      ) : account.data?.isAdmin ? (
        <>
          <div
            className="mt-6 grid gap-3 sm:grid-cols-2"
            role="tablist"
            aria-label="Apartados principales de administración"
          >
            {PRIMARY_SECTIONS.map(({ id, label, detail, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={section === id}
                onClick={() => setSection(id)}
                className={`flex min-h-20 items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  section === id
                    ? "border-gold/50 bg-gold/10"
                    : "border-line bg-surface hover:border-gold/30 hover:bg-accent/40"
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-surface">
                  <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-serif text-xl text-foreground">{label}</span>
                  <span className="mt-0.5 block font-sans text-xs leading-relaxed text-muted-foreground">
                    {detail}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <details className="mt-4 rounded-2xl border border-line bg-surface" open={isTool}>
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4">
              <span>
                <span className="flex items-center gap-2 font-serif text-xl text-foreground">
                  <Wrench className="h-4 w-4 text-gold" aria-hidden="true" />
                  Más herramientas
                </span>
                <span className="mt-0.5 block font-sans text-xs text-muted-foreground">
                  Seguimiento, preguntas, disciplinas y diálogos
                </span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            </summary>
            <div
              className="flex flex-wrap gap-2 border-t border-line p-4"
              role="tablist"
              aria-label="Herramientas de administración"
            >
              {TOOL_SECTIONS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={section === id}
                  onClick={() => setSection(id)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 font-sans text-xs font-bold transition-colors ${
                    section === id
                      ? "border-gold/40 bg-gold/10 text-gold"
                      : "border-line bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </details>

          <div className="mt-5">
            {section === "auditoria" ? <PlatformAuditQueue /> : null}
            {section === "centros" ? <PlatformAdminCenters /> : null}
            {section === "users" ? <AdminUsers /> : null}
            {section === "academy" ? <AdminAcademy /> : null}
            {section === "questions" ? <AdminQuestions /> : null}
            {section === "disciplines" ? <AdminDisciplines /> : null}
            {section === "dialogues" ? <AdminDialogues /> : null}
          </div>
        </>
      ) : null}
      <Outlet />
    </SiteShell>
  );
}
