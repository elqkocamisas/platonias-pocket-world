import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { WorkspaceNav } from "@/components/workspace-nav";

function Brand() {
  return (
    <span className="flex items-center gap-2">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-xl leading-none text-primary-foreground"
        aria-hidden="true"
      >
        λ
      </span>
      <span className="hidden font-serif text-2xl font-semibold text-foreground sm:inline">
        lagrange
      </span>
    </span>
  );
}

type Props = {
  children: ReactNode;
  backTo?: "/" | "/academia" | "/academia/progreso";
  backLabel?: string;
};

export function AcademyShell({ children, backTo = "/academia", backLabel = "Cursos" }: Props) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top sticky top-0 z-30 border-b border-line bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" aria-label="Lagrange Academia, inicio" className="shrink-0">
              <Brand />
            </Link>
            <span className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
            <Link
              to={backTo}
              className="flex min-w-0 items-center gap-1 rounded-lg px-1 py-2 font-sans text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
            >
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{backLabel}</span>
            </Link>
          </div>
        </div>
        <WorkspaceNav />
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 pb-16 sm:px-8">{children}</main>

      <footer className="border-t border-line bg-surface px-5 py-6 sm:px-8 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 font-sans text-xs font-semibold text-muted-foreground">
          <p>Lagrange Academia</p>
          <nav aria-label="Enlaces legales" className="flex gap-4">
            <Link to="/privacidad" className="transition-colors hover:text-primary">
              Privacidad
            </Link>
            <Link to="/terminos" className="transition-colors hover:text-primary">
              Términos
            </Link>
          </nav>
        </div>
      </footer>

      <Toaster position="top-center" />
    </div>
  );
}
