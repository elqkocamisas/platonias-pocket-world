import { Link, useLocation } from "@tanstack/react-router";
import { CircleUserRound, Download, Search, Share, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { PlatformTenantChip } from "@/components/platform/platform-tenant-chip";
import { EvidenceSheet } from "@/components/workspace/evidence-sheet";
import { WorkspaceCommand } from "@/components/workspace/workspace-command";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { WorkspaceDrawer } from "@/components/workspace/workspace-drawer";
import { WorkspaceBottomNav, WorkspaceSidebar } from "@/components/workspace-nav";
import { useAuth } from "@/lib/auth-context";
import { isPublicRoute } from "@/lib/public-routes";
import { useInstallPrompt } from "@/lib/pwa";

export { WORKSPACE_TABS } from "@/components/workspace-nav";

function Brand({ context = "app" }: { context?: "app" | "paas" }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl leading-none text-primary-foreground"
        aria-hidden="true"
      >
        λ
      </span>
      <span className="min-w-0">
        <span className="block font-serif text-[27px] font-semibold leading-none tracking-[-0.02em] text-foreground">
          lagrange
        </span>
        <span className="mt-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
          {context === "paas" ? "PaaS" : "Academia"}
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
            {showIosHint ? "Añadir a inicio" : "Instalar app"}
          </p>
          {showIosHint ? (
            <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">
              Compartir → Añadir a pantalla de inicio
            </p>
          ) : null}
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
  const { pathname } = useLocation();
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

  if (isPublicRoute(pathname)) {
    return (
      <div className="min-h-screen bg-background">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:font-sans focus:text-sm focus:font-bold focus:text-primary-foreground"
        >
          Saltar al contenido
        </a>
        <header className="border-b border-line/80 bg-background/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <Link to="/" aria-label="Lagrange Academia, inicio">
              <Brand context={pathname === "/paas" ? "paas" : "app"} />
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-surface px-4 py-2.5 font-sans text-xs font-bold text-muted-foreground transition-colors hover:border-gold/40 hover:text-foreground"
            >
              {pathname === "/paas" ? "Abrir app" : "Volver al inicio"}
            </Link>
          </div>
        </header>
        <main id="contenido" className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-line bg-surface px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <span className="font-serif text-lg text-foreground">lagrange</span>
            <nav
              aria-label="Legal"
              className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-xs font-semibold text-muted-foreground"
            >
              <Link to="/paas" className="hover:text-primary">
                PaaS
              </Link>
              <Link to="/instalar" className="hover:text-primary">
                Instalar app
              </Link>
              <Link to="/privacidad" className="hover:text-primary">
                Privacidad
              </Link>
              <Link to="/terminos" className="hover:text-primary">
                Términos
              </Link>
            </nav>
          </div>
        </footer>
        <Toaster position="top-center" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:font-sans focus:text-sm focus:font-bold focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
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
                aria-label={session ? "Abrir menú y cuenta" : "Abrir menú de acceso"}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <CircleUserRound className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <main
          id="contenido"
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-16"
        >
          {children}
        </main>

        <footer className="hidden border-t border-line bg-surface px-4 py-5 sm:px-6 lg:block lg:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <span className="font-serif text-lg text-foreground">lagrange</span>
            <nav
              aria-label="Legal"
              className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-xs font-semibold text-muted-foreground"
            >
              <Link to="/paas" className="hover:text-primary">
                PaaS
              </Link>
              <Link to="/instalar" className="hover:text-primary">
                Instalar app
              </Link>
              <Link to="/privacidad" className="hover:text-primary">
                Privacidad
              </Link>
              <Link to="/terminos" className="hover:text-primary">
                Términos
              </Link>
            </nav>
          </div>
        </footer>
      </div>

      <WorkspaceBottomNav />
      <WorkspaceCommand />
      <WorkspaceDrawer />
      <EvidenceSheet />
      <InstallBanner />
      <Toaster position="top-center" />
    </div>
  );
}
