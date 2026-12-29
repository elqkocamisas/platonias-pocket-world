import { Link } from "@tanstack/react-router";
import {
  Brain,
  CalendarClock,
  Download,
  ExternalLink,
  LogIn,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { useAuth } from "@/lib/auth-context";
import { usePlatform } from "@/lib/platform/use-platform";
import { useInstallPrompt } from "@/lib/pwa";

const ITEMS = [
  {
    label: "Mi espacio",
    detail: "Perfil, fuentes y diálogos",
    to: "/account" as const,
    Icon: UserRound,
  },
  {
    label: "Ajustes y privacidad",
    detail: "Seguridad, datos y permisos",
    to: "/account" as const,
    hash: "seguridad",
    Icon: Settings,
  },
  {
    label: "Mapa conceptual",
    detail: "Conceptos, relaciones y citas",
    to: "/semantics" as const,
    Icon: Brain,
  },
  {
    label: "Aprender",
    detail: "Estudio, examen, repaso y progreso",
    to: "/aprender" as const,
    Icon: Sparkles,
  },
  {
    label: "Repaso",
    detail: "Lo que toca repasar y tus lagunas",
    to: "/aprender/repaso" as const,
    Icon: CalendarClock,
  },
];

export function WorkspaceDrawer() {
  const { drawerOpen, setDrawerOpen, setCommandOpen } = useWorkspace();
  const { session } = useAuth();
  const platform = usePlatform();
  const { canInstall, installed, install } = useInstallPrompt();
  const close = () => setDrawerOpen(false);

  return (
    <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" className="w-[min(92vw,23rem)] overflow-y-auto p-0">
        <div className="flex min-h-full flex-col">
          <SheetHeader className="border-b border-line bg-secondary/40 p-5 text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Tu espacio</p>
            <SheetTitle className="mt-1 font-serif text-3xl">Mi espacio</SheetTitle>
            <SheetDescription className="font-serif text-sm text-muted-foreground">
              {session?.user.email ?? "Entra para guardar tu perfil, tus diálogos y tu progreso."}
            </SheetDescription>
            {platform.tenant ? (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-gold">
                {platform.tenant.name} ·{" "}
                {platform.isAdmin
                  ? "Administrador"
                  : platform.role === "tutor"
                    ? "Tutor"
                    : "Alumno"}
              </p>
            ) : platform.ready ? (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-gold">
                Sin centro asignado
              </p>
            ) : null}
            {!session ? (
              <Link
                to="/account"
                onClick={close}
                className="mt-3 inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-3 py-2 font-sans text-xs font-bold text-primary-foreground"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar
              </Link>
            ) : null}
          </SheetHeader>

          <nav aria-label="Tu espacio" className="flex-1 p-3">
            <ul className="space-y-1">
              {ITEMS.map(({ label, detail, to, hash, Icon }) => (
                <li key={label}>
                  <Link
                    to={to}
                    {...(hash ? { hash } : {})}
                    onClick={close}
                    className="flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-accent"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-background">
                      <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-sans text-sm font-bold text-foreground">
                        {label}
                      </span>
                      <span className="mt-0.5 block font-sans text-xs leading-relaxed text-muted-foreground">
                        {detail}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
              {platform.isAdmin ? (
                <li>
                  <Link
                    to="/admin"
                    search={{ seccion: "auditoria" }}
                    onClick={close}
                    className="flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-accent"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-background">
                      <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-sans text-sm font-bold text-foreground">
                        Revisión de fuentes
                      </span>
                      <span className="mt-0.5 block font-sans text-xs leading-relaxed text-muted-foreground">
                        Fuentes que esperan aprobación
                      </span>
                    </span>
                  </Link>
                </li>
              ) : null}
            </ul>

            <button
              type="button"
              onClick={() => {
                close();
                setCommandOpen(true);
              }}
              className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-background">
                <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-sans text-sm font-bold text-foreground">
                  Buscar o ir a…
                </span>
                <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                  ⌘K / Ctrl K
                </span>
              </span>
            </button>
          </nav>

          <div className="border-t border-line p-4">
            {!installed && canInstall ? (
              <button
                type="button"
                onClick={() => void install()}
                className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 font-sans text-xs font-bold text-foreground transition-colors hover:bg-accent"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Instalar la app
              </button>
            ) : null}
            <div className="flex flex-wrap gap-x-4 gap-y-2 font-sans text-[11px] font-semibold text-muted-foreground">
              <Link to="/privacidad" onClick={close} className="hover:text-primary">
                Privacidad
              </Link>
              <Link to="/terminos" onClick={close} className="hover:text-primary">
                Términos
              </Link>
              <Link
                to="/clasico"
                onClick={close}
                className="inline-flex items-center gap-1 hover:text-primary"
              >
                Clásico
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
