import { Link, useLocation } from "@tanstack/react-router";
import {
  Download,
  FlaskConical,
  GraduationCap,
  Home,
  Library,
  Map as MapIcon,
  MessageCircle,
  Podcast,
  Share,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { useInstallPrompt } from "@/lib/pwa";

export const WORKSPACE_TABS = [
  { to: "/", label: "Inicio", Icon: Home },
  { to: "/map", label: "Mapa", Icon: MapIcon },
  { to: "/lab", label: "Laboratorio", Icon: FlaskConical },
  { to: "/sources", label: "Fuentes", Icon: Library },
  { to: "/study", label: "Estudio", Icon: GraduationCap },
  { to: "/progress", label: "Progreso", Icon: TrendingUp },
  { to: "/dialogues", label: "Diálogos", Icon: MessageCircle },
  { to: "/podcast", label: "Podcast", Icon: Podcast },
  { to: "/account", label: "Cuenta", Icon: User },
] as const;

function Lambda({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 font-serif text-lg leading-none text-gold ${className}`}
      aria-hidden="true"
    >
      λ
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
    <div className="fixed inset-x-0 bottom-[calc(7.5rem+env(safe-area-inset-bottom))] z-40 px-4">
      <div className="mx-auto flex max-w-md items-start gap-3 rounded-xl border border-gold/25 bg-surface-raised/95 p-4 shadow-2xl backdrop-blur">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-serif text-base leading-snug text-foreground">
            {showIosHint
              ? "Añade Lagrange a tu pantalla de inicio"
              : "Instala Lagrange Workspace en tu teléfono"}
          </p>
          <p className="mt-1 font-mono text-xs leading-relaxed text-muted-foreground">
            {showIosHint
              ? "Toca Compartir y elige «Añadir a la pantalla de inicio»."
              : "Se abre a pantalla completa, sin pasar por la tienda."}
          </p>
          {showIosHint ? (
            <p className="mt-2 flex items-center gap-1.5 font-mono text-xs text-gold">
              <Share className="h-3.5 w-3.5" aria-hidden="true" /> Compartir
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void install()}
              className="mt-3 inline-flex items-center rounded-md bg-primary px-3 py-1.5 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Instalar
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar aviso de instalación"
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navegación principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/95 backdrop-blur"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {WORKSPACE_TABS.map(({ to, label, Icon }) => {
          const active = pathname.startsWith(to);
          return (
            <li key={to} className="min-w-0">
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={`flex w-full flex-col items-center gap-1 py-2.5 font-mono text-[11px] transition-colors ${
                  active ? "text-gold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { canInstall, installed, platform, install } = useInstallPrompt();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top sticky top-0 z-30 border-b border-line bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <Lambda />
            <span className="font-serif text-xl tracking-wide text-foreground">Lagrange</span>
          </Link>

          <div className="flex items-center gap-5">
            <nav aria-label="Secciones" className="hidden items-center gap-5 sm:flex">
              {WORKSPACE_TABS.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  className="font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-gold"
                >
                  {label}
                </Link>
              ))}
            </nav>
            {!installed && (canInstall || platform === "android") ? (
              <button
                type="button"
                onClick={() => void install()}
                className="hidden items-center gap-1.5 rounded-md border border-gold/30 px-3 py-1.5 font-mono text-xs text-gold transition-colors hover:bg-gold/10 sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Instalar
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-40">{children}</main>

      <footer className="border-t border-line px-4 pb-36 pt-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Lagrange Workspace · Fuentes, diálogos, podcast y cuenta
        </p>
        <p className="mt-2 font-mono text-[11px] text-muted-foreground">
          Contacto:{" "}
          <a
            href="mailto:sampayo@gmail.com"
            className="text-gold underline-offset-4 hover:underline"
          >
            sampayo@gmail.com
          </a>
        </p>
        <nav aria-label="Legal" className="mt-3 flex justify-center gap-4 font-mono text-[11px]">
          <Link to="/privacidad" className="text-muted-foreground hover:text-gold">
            Privacidad
          </Link>
          <Link to="/terminos" className="text-muted-foreground hover:text-gold">
            Términos
          </Link>
        </nav>
      </footer>

      <InstallBanner />
      <BottomNav />
      <Toaster position="top-center" />
    </div>
  );
}
