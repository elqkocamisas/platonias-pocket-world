import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import {
  MasterAccessPanel,
  MasterAuditPanel,
  MasterCentersPanel,
  MasterCorpusPanel,
  MasterCoursesPanel,
  MasterDistributionPanel,
  MasterObservatoryPanel,
  MasterOverviewPanel,
  MasterSettingsPanel,
} from "@/components/master/master-panels";
import { MasterShell, type MasterSection } from "@/components/master/master-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/workspace/state-panel";
import { getAccount } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";

const SEARCH_IDS = [
  "acceso",
  "panel",
  "centros",
  "auditoria",
  "observatorio",
  "corpus",
  "cursos",
  "distribucion",
  "configuracion",
  "users",
  "academy",
  "questions",
  "disciplines",
  "dialogues",
] as const;

type SearchId = (typeof SEARCH_IDS)[number];

function resolveSection(value: SearchId | undefined): MasterSection {
  if (value === "acceso" || value === "centros" || value === "auditoria") return value;
  if (value === "observatorio" || value === "corpus" || value === "cursos") return value;
  if (value === "distribucion" || value === "configuracion" || value === "panel") return value;
  if (value === "academy") return "observatorio";
  if (value === "users") return "centros";
  if (value === "questions" || value === "disciplines" || value === "dialogues") {
    return "configuracion";
  }
  return "panel";
}

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ seccion: z.enum(SEARCH_IDS).optional() }),
  head: () => ({
    meta: [
      { title: "PaaS · Lagrange" },
      {
        name: "description",
        content:
          "Consola de la Cuenta Maestra: centros, auditoría, corpus y distribución de la app.",
      },
      { property: "og:title", content: "PaaS · Lagrange" },
      { property: "og:description", content: "Consola privada de rectoría de la PaaS." },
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
  const navigate = useNavigate();
  const location = useLocation();
  const [section, setSection] = useState<MasterSection>(() => resolveSection(seccion));

  useEffect(() => {
    setSection(resolveSection(seccion));
  }, [seccion]);

  const account = useQuery({
    queryKey: ["account"],
    queryFn: () => fetchAccount(),
    enabled: !loading && Boolean(session),
  });

  if (location.pathname !== "/admin") {
    return <Outlet />;
  }

  const select = (next: MasterSection) => {
    setSection(next);
    void navigate({ to: "/admin", search: { seccion: next } });
  };

  if (loading || account.isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <LoadingState label="Comprobando permisos…" rows={2} />
      </div>
    );
  }

  if (account.error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <ErrorState
          title="No se pudo comprobar tu acceso"
          description={account.error.message}
          onRetry={() => void account.refetch()}
        />
      </div>
    );
  }

  if (!account.data?.isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <EmptyState
          icon={ShieldCheck}
          title="Sin acceso"
          description="Esta consola solo está disponible para la Cuenta Maestra y las cuentas con rol de administración."
          action={
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-3 font-sans text-sm font-bold text-primary-foreground hover:bg-primary/90"
            >
              Volver al inicio
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <MasterShell active={section}>
      {section === "acceso" ? <MasterAccessPanel /> : null}
      {section === "panel" ? <MasterOverviewPanel /> : null}
      {section === "centros" ? <MasterCentersPanel /> : null}
      {section === "auditoria" ? <MasterAuditPanel /> : null}
      {section === "observatorio" ? <MasterObservatoryPanel /> : null}
      {section === "corpus" ? <MasterCorpusPanel /> : null}
      {section === "cursos" ? <MasterCoursesPanel /> : null}
      {section === "distribucion" ? <MasterDistributionPanel /> : null}
      {section === "configuracion" ? <MasterSettingsPanel /> : null}
    </MasterShell>
  );
}
