import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  CircleUserRound,
  Download,
  Headphones,
  LibraryBig,
  MessagesSquare,
  Share,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { WorkspaceNav } from "@/components/workspace-nav";
import { useAuth } from "@/lib/auth-context";
import { useInstallPrompt } from "@/lib/pwa";

export const WORKSPACE_TABS = [
  { to: "/academia", label: "Cursos", Icon: BookOpen },
  { to: "/sources", label: "Biblioteca", Icon: LibraryBig },
  { to: "/dialogues", label: "Tutor", Icon: MessagesSquare },
  { to: "/podcast", label: "Podcast", Icon: Headphones },
  { to: "/account", label: "Mi espacio", Icon: CircleUserRound },
] as const;

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl leading-none text-primary-foreground"
        aria-hidden="true"
      >
        λ
      </span>
      <span className={compact ? "sr-only" : "min-w-0"}>
        <span className="block font-serif text-[27px] font-semibold leading-none tracking-[-0.02em] text-foreground">
          lagrange
        </span>
        <span className="mt-1 block font-sans text-[9px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
          academia
        </span>
      </span>
    </span>
  );
}

function InstallBanner() {
  const { canInstall, installed, platform, install } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(false);

  if (installed || dismissed) return null;

  const showIosHint = platform === "ios";
  if (!showIosHint && !canInstall) return null;

  return (
    <div className="fixed inset-x-0 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-40 px-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[22rem]">
      <div className="mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-line bg-surface/95 p-4 shadow-paper backdrop-blur">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-sans text-sm font-bold leading-snug text-foreground">
            {showIosHint
              ? "Añade Lagrange a tu pantalla de inicio"
              : "Instala Lagrange Academia en tu teléfono"}
          </p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
            {showIosHint
              ? "Toca Compartir y elige «Añadir a la pantalla de inicio»."
              : "Ten tus cursos a un toque, sin pasar por la tienda."}
          </p>
          {showIosHint ? (
            <p className="mt-2 flex items-center gap-1.5 font-sans text-xs font-semibold text-primary">
              <Share className="h-3.5 w-3.5" aria-hidden="true" /> Compartir
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void install()}
              className="mt-3 inline-flex items-center rounded-lg bg-primary px-3 py-2 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Instalar
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar aviso de instalación"
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { canInstall, installed, install } = useInstallPrompt();
  const { session } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top sticky top-0 z-30 border-b border-line/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link to="/" aria-label="Lagrange Academia, inicio">
            <Brand />
          </Link>

          <div className="flex items-center gap-3">
            {!installed && canInstall ? (
              <button
                type="button"
                onClick={() => void install()}
                className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-2 font-sans text-xs font-bold text-foreground transition-colors hover:bg-accent xl:inline-flex"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Instalar
              </button>
            ) : null}
            <Link
              to="/account"
              aria-label={session ? "Mi espacio" : "Entrar"}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 sm:px-4"
            >
              <CircleUserRound className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{session ? "Mi espacio" : "Entrar"}</span>
            </Link>
          </div>
        </div>
        <WorkspaceNav />
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 pb-16 sm:px-8">{children}</main>

      <footer className="border-t border-line bg-surface px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Link to="/" aria-label="Lagrange Academia, inicio">
              <Brand />
            </Link>
            <p className="mt-4 max-w-sm font-sans text-sm leading-6 text-muted-foreground">
              Aprende con método para la PAU, tus cursos y tus oposiciones. Tu progreso y tus
              materiales, en un mismo espacio.
            </p>
          </div>
          <div>
            <nav
              aria-label="Enlaces de interés"
              className="flex flex-wrap gap-x-5 gap-y-3 font-sans text-xs font-semibold"
            >
              <Link to="/privacidad" className="text-muted-foreground hover:text-primary">
                Privacidad
              </Link>
              <Link to="/terminos" className="text-muted-foreground hover:text-primary">
                Términos
              </Link>
              <Link to="/clasico" className="text-muted-foreground hover:text-primary">
                Experiencia clásica
              </Link>
            </nav>
            <a
              href="mailto:sampayo@gmail.com"
              className="mt-4 inline-flex items-center gap-2 font-sans text-xs font-semibold text-primary hover:underline"
            >
              ¿Necesitas ayuda? Escríbenos <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      <InstallBanner />
      <Toaster position="top-center" />
    </div>
  );
}
