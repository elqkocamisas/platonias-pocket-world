import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { SiteShell } from "@/components/site-shell";
import { AdminUsers } from "@/components/admin-users";
import { AdminQuestions } from "@/components/admin-questions";
import { AdminPhilosophies } from "@/components/admin-philosophies";
import { AdminDialogues } from "@/components/admin-dialogues";
import { getAccount } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";

const SECTIONS = [
  { id: "users", label: "Usuarios y permisos" },
  { id: "questions", label: "Preguntas" },
  { id: "philosophies", label: "Filosofías" },
  { id: "dialogues", label: "Diálogos" },
] as const;

type Section = (typeof SECTIONS)[number]["id"];

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administración · Sistema Lagrange" },
      { name: "description", content: "Gestiona usuarios, permisos, preguntas, filosofías y diálogos de Sistema Lagrange." },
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
  const [section, setSection] = useState<Section>("users");
  const account = useQuery({ queryKey: ["account"], queryFn: () => fetchAccount(), enabled: !loading && Boolean(session) });

  return (
    <SiteShell>
      <section className="pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Acceso restringido</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Administración</h1>
        <p className="mt-2 font-serif text-lg text-muted-foreground">Gestiona el contenido y los permisos de Lagrange.</p>
      </section>

      {account.isLoading ? <p className="mt-8 font-serif text-muted-foreground">Comprobando permisos…</p> : null}
      {account.data && !account.data.isAdmin ? <p className="mt-8 rounded-xl border border-destructive/40 bg-surface p-5 font-serif text-lg text-foreground">Tu cuenta no tiene permisos de administración.</p> : null}
      {account.data?.isAdmin ? (
        <>
          <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Apartados de administración">
            {SECTIONS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={section === item.id} onClick={() => setSection(item.id)} className={`shrink-0 rounded-md border px-3 py-2 font-mono text-xs ${section === item.id ? "border-gold/40 bg-gold/10 text-gold" : "border-line text-muted-foreground"}`}>{item.label}</button>
            ))}
          </div>
          {section === "users" ? <AdminUsers /> : null}
          {section === "questions" ? <AdminQuestions /> : null}
          {section === "philosophies" ? <AdminPhilosophies /> : null}
          {section === "dialogues" ? <AdminDialogues /> : null}
        </>
      ) : null}
      <Outlet />
    </SiteShell>
  );
}
