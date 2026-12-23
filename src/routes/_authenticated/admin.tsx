import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";

import { SiteShell } from "@/components/site-shell";
import { AdminAcademy } from "@/components/admin-academy";
import { AdminUsers } from "@/components/admin-users";
import { AdminQuestions } from "@/components/admin-questions";
import { AdminDisciplines } from "@/components/admin-disciplines";
import { AdminDialogues } from "@/components/admin-dialogues";
import { PlatformAdminCenters, PlatformAuditQueue } from "@/components/platform/admin-platform";
import { getAccount } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";

const SECTIONS = [
  { id: "users", label: "Tutorados y tutores" },
  { id: "academy", label: "Progreso de tutorados" },
  { id: "questions", label: "Preguntas" },
  { id: "disciplines", label: "Disciplinas" },
  { id: "dialogues", label: "Diálogos" },
  { id: "centros", label: "Centros" },
  { id: "auditoria", label: "Auditoría" },
] as const;

type Section = (typeof SECTIONS)[number]["id"];

const SEARCH_SCHEMA = z.object({
  seccion: z
    .enum(["users", "academy", "questions", "disciplines", "dialogues", "centros", "auditoria"])
    .optional(),
});

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: SEARCH_SCHEMA,
  head: () => ({
    meta: [
      { title: "Academia privada · Sistema Lagrange" },
      {
        name: "description",
        content: "Panel del tutor: progreso de cada tutorado, cursos, permisos y contenido.",
      },
      { property: "og:title", content: "Administración · Sistema Lagrange" },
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
  const [section, setSection] = useState<Section>(seccion ?? "users");
  const account = useQuery({
    queryKey: ["account"],
    queryFn: () => fetchAccount(),
    enabled: !loading && Boolean(session),
  });

  useEffect(() => {
    if (seccion) setSection(seccion);
  }, [seccion]);

  return (
    <SiteShell>
      <section className="pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Panel del tutor</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Academia privada</h1>
        <p className="mt-2 font-serif text-lg text-muted-foreground">
          Sigue el progreso de cada tutorado, asigna cursos y reinicia recorridos.
        </p>
      </section>

      {account.isLoading ? (
        <p className="mt-8 font-serif text-muted-foreground">Comprobando permisos…</p>
      ) : null}
      {account.data && !account.data.isAdmin ? (
        <p className="mt-8 rounded-xl border border-destructive/40 bg-surface p-5 font-serif text-lg text-foreground">
          Tu cuenta no tiene permisos de administración.
        </p>
      ) : null}
      {account.data?.isAdmin ? (
        <>
          <div
            className="mt-8 flex gap-2 overflow-x-auto pb-2"
            role="tablist"
            aria-label="Apartados de administración"
          >
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={section === item.id}
                onClick={() => setSection(item.id)}
                className={`shrink-0 rounded-md border px-3 py-2 font-mono text-xs ${section === item.id ? "border-gold/40 bg-gold/10 text-gold" : "border-line text-muted-foreground"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {section === "users" ? <AdminUsers /> : null}
          {section === "academy" ? <AdminAcademy /> : null}
          {section === "questions" ? <AdminQuestions /> : null}
          {section === "disciplines" ? <AdminDisciplines /> : null}
          {section === "dialogues" ? <AdminDialogues /> : null}
          {section === "centros" ? <PlatformAdminCenters /> : null}
          {section === "auditoria" ? <PlatformAuditQueue /> : null}
        </>
      ) : null}
      <Outlet />
    </SiteShell>
  );
}
