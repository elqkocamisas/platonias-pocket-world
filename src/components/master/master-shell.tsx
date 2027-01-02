import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  BookOpenCheck,
  Building2,
  ChevronLeft,
  Database,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LibraryBig,
  ShieldCheck,
  Smartphone,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth-context";
import { usePlatform } from "@/lib/platform/use-platform";
import { isMasterEmail } from "@/lib/roles";

export type MasterSection =
  | "acceso"
  | "panel"
  | "centros"
  | "auditoria"
  | "observatorio"
  | "corpus"
  | "cursos"
  | "distribucion"
  | "configuracion";

export const MASTER_SECTIONS: readonly {
  id: MasterSection;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
}[] = [
  { id: "acceso", label: "Puente a la app", shortLabel: "Puente", Icon: UserRoundCog },
  { id: "panel", label: "Panel global", shortLabel: "Panel", Icon: LayoutDashboard },
  { id: "centros", label: "Centros y roles", shortLabel: "Centros", Icon: Building2 },
  { id: "auditoria", label: "Auditoría de contenido", shortLabel: "Auditoría", Icon: ShieldCheck },
  {
    id: "observatorio",
    label: "Observatorio de aprendizaje",
    shortLabel: "Observatorio",
    Icon: Activity,
  },
  { id: "corpus", label: "Corpus y RAG", shortLabel: "Corpus", Icon: Database },
  { id: "cursos", label: "Cursos y certificados", shortLabel: "Cursos", Icon: BookOpenCheck },
  {
    id: "distribucion",
    label: "Distribución de la app",
    shortLabel: "Distribución",
    Icon: Smartphone,
  },
  { id: "configuracion", label: "Configuración", shortLabel: "Configuración", Icon: KeyRound },
];

const ROLE_LABEL = {
  admin: "Administrador",
  tutor: "Tutor",
  student: "Alumno",
} as const;

function Brand({ master }: { master: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl leading-none text-primary-foreground"
        aria-hidden="true"
      >
        λ
      </span>
      <span className="min-w-0">
        <span className="block font-serif text-[26px] font-semibold leading-none tracking-[-0.02em] text-foreground">
          lagrange
        </span>
        <span className="mt-1 block font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
          {master ? "PaaS · Cuenta Maestra" : "PaaS · Administración"}
        </span>
      </span>
    </span>
  );
}

export function MasterShell({ active, children }: { active: MasterSection; children: ReactNode }) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const platform = usePlatform();
  const master = isMasterEmail(session?.user.email);
  const role = platform.isAdmin ? "admin" : platform.role;

  const select = (section: MasterSection) => {
    void navigate({ to: "/admin", search: { seccion: section } });
  };

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:font-sans focus:text-sm focus:font-bold focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <aside
        aria-label="Navegación de la PaaS"
        className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-line bg-surface lg:flex"
      >
        <div className="flex h-20 shrink-0 items-center border-b border-line px-5">
          <Brand master={master} />
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <p className="px-3 pb-2 pt-2 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Gobierno de la PaaS
          </p>
          <ul className="space-y-1">
            {MASTER_SECTIONS.map(({ id, label, Icon }) => {
              const current = active === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => select(id)}
                    aria-current={current ? "page" : undefined}
                    className={`relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-sans text-sm font-semibold transition-colors ${
                      current
                        ? "bg-secondary text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    {current ? (
                      <span
                        className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 truncate">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-2 border-t border-line p-3">
          <div className="rounded-xl border border-line bg-background p-3">
            <p className="font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Contexto
            </p>
            <p className="mt-1 truncate font-serif text-base text-foreground">
              {platform.tenant?.name ?? "Todos los centros"}
            </p>
            <p className="mt-0.5 font-sans text-[11px] font-semibold text-gold">
              {role ? ROLE_LABEL[role] : "Sin rol"}
            </p>
          </div>
          <Link
            to="/"
            className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 font-sans text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Abrir app
          </Link>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="safe-top sticky top-0 z-30 border-b border-line bg-background/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-3 py-3">
            <Brand master={master} />
            <Link
              to="/"
              aria-label="Abrir app"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted-foreground"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
          <div className="px-3 pb-3">
            <label className="block font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Módulo
              <select
                value={active}
                onChange={(event) => select(event.target.value as MasterSection)}
                className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-sans text-sm font-semibold text-foreground"
              >
                {MASTER_SECTIONS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        <main
          id="contenido"
          className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export function MasterPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
          PaaS · Cuenta Maestra
        </p>
        <h1 className="mt-2 font-serif text-3xl text-foreground sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl font-sans text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}

export function MasterCard({
  title,
  value,
  detail,
  Icon = LibraryBig,
}: {
  title: string;
  value: string | number;
  detail?: string;
  Icon?: LucideIcon;
}) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-4">
      <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
      <p className="mt-3 font-serif text-3xl text-foreground">{value}</p>
      <p className="mt-0.5 font-sans text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
        {title}
      </p>
      {detail ? <p className="mt-2 font-sans text-xs text-muted-foreground">{detail}</p> : null}
    </article>
  );
}
