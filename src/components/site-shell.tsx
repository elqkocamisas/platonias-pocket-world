import { Link, useLocation } from "@tanstack/react-router";
import { Library, MessageCircle, Podcast, User } from "lucide-react";
import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";

export const WORKSPACE_TABS = [
  { to: "/sources", label: "Fuentes", Icon: Library },
  { to: "/dialogues", label: "Diálogos", Icon: MessageCircle },
  { to: "/podcast", label: "Podcast", Icon: Podcast },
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

function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navegación principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/95 backdrop-blur"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-3">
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
            <Link
              to="/account"
              aria-label="Mi cuenta"
              className="text-muted-foreground transition-colors hover:text-gold"
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-32">{children}</main>

      <footer className="border-t border-line px-4 pb-28 pt-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Lagrange Workspace · Fuentes, diálogos y podcast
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

      <BottomNav />
      <Toaster position="top-center" />
    </div>
  );
}
