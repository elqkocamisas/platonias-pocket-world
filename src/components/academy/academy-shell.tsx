import { Link, useLocation } from "@tanstack/react-router";
import { ChevronLeft, User } from "lucide-react";
import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";

function Lambda() {
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 font-serif text-sm leading-none text-gold"
      aria-hidden="true"
    >
      λ
    </span>
  );
}

type Props = {
  children: ReactNode;
  backTo?: "/" | "/academia" | "/academia/progreso";
  backLabel?: string;
};

export function AcademyShell({ children, backTo = "/academia", backLabel = "Academia" }: Props) {
  const { pathname } = useLocation();
  const onProgress = pathname === "/academia/progreso";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top sticky top-0 z-30 border-b border-line/80 bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-2.5">
          <Link to={backTo} className="flex min-w-0 items-center gap-2">
            <ChevronLeft className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <Lambda />
            <span className="truncate font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {backLabel}
            </span>
          </Link>

          <nav className="flex shrink-0 items-center gap-3" aria-label="Academia">
            {!onProgress ? (
              <Link
                to="/academia/progreso"
                className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-gold"
              >
                Progreso
              </Link>
            ) : (
              <Link
                to="/academia"
                className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-gold"
              >
                Cursos
              </Link>
            )}
            <Link
              to="/account"
              aria-label="Cuenta"
              className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-gold"
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16">{children}</main>

      <footer className="mx-auto flex w-full max-w-2xl items-center justify-center gap-4 px-4 pb-8 font-mono text-[10px] uppercase tracking-widest text-muted-foreground print:hidden">
        <Link to="/sources" className="transition-colors hover:text-gold">
          Fuentes
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/dialogues" className="transition-colors hover:text-gold">
          Diálogos
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/account" className="transition-colors hover:text-gold">
          Cuenta
        </Link>
      </footer>

      <Toaster position="top-center" />
    </div>
  );
}
