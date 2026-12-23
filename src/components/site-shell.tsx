import { Link } from "@tanstack/react-router";
import { ArrowRight, CircleUserRound, Download, Search, Share, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { PlatformTenantChip } from "@/components/platform/platform-tenant-chip";
import { ContextBar } from "@/components/workspace/context-bar";
import { EvidenceSheet } from "@/components/workspace/evidence-sheet";
import { WorkspaceCommand } from "@/components/workspace/workspace-command";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { WorkspaceDrawer } from "@/components/workspace/workspace-drawer";
import { WorkspaceBottomNav, WorkspaceSidebar } from "@/components/workspace-nav";
import { useAuth } from "@/lib/auth-context";
import { useInstallPrompt } from "@/lib/pwa";

export { WORKSPACE_TABS } from "@/components/workspace-nav";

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
    <div className="fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 px-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[22rem]">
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
              className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-3 py-2 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Instalar
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar aviso de instalación"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { setCommandOpen, setDrawerOpen } = useWorkspace();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCommandOpen]);

  return (
    <div className="min-h-screen bg-background">
      <WorkspaceSidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />

      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-200 ${
          collapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <header className="safe-top sticky top-0 z-30 border-b border-line/80 bg-background/95 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3">
            <Link to="/" aria-label="Lagrange Academia, inicio">
              <Brand />
            </Link>

            <div className="flex items-center gap-1.5">
              <PlatformTenantChip />
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label="Buscar o ir a una sección"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-muted-foreground transition-colors hover:border-gold/40 hover:text-foreground"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={session ? "Abrir mi espacio" : "Abrir acceso"}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <CircleUserRound className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <div className="border-b border-line/60 bg-background/95">
          <ContextBar />
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-16">
          {children}
        </main>

        <footer className="border-t border-line bg-surface px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-8">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Brand compact />
              <p className="font-sans text-xs leading-5 text-muted-foreground">
                Un espacio. Cuatro formas de estudiar. Todo en contexto.
              </p>
            </div>
            <nav
              aria-label="Enlaces de interés"
              className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-xs font-semibold text-muted-foreground"
            >
              <Link to="/privacidad" className="hover:text-primary">
                Privacidad
              </Link>
              <Link to="/terminos" className="hover:text-primary">
                Términos
              </Link>
              <Link to="/clasico" className="hover:text-primary">
                Experiencia clásica
              </Link>
              <a
                href="mailto:sampayo@gmail.com"
                className="inline-flex items-center gap-1.5 text-primary hover:underline"
              >
                ¿Necesitas ayuda? <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </nav>
          </div>
        </footer>
      </div>

      <WorkspaceCommand />
      <WorkspaceDrawer />
      <EvidenceSheet />
      <InstallBanner />
      <Toaster position="top-center" />
    </div>
  );
}
