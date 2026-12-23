import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

import { SiteShell } from "@/components/site-shell";

type Props = {
  children: ReactNode;
  backTo?: "/" | "/academia" | "/academia/progreso";
  backLabel?: string;
};

export function AcademyShell({ children, backTo = "/academia", backLabel = "Cursos" }: Props) {
  return (
    <SiteShell>
      <div className="pt-4 print:hidden">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1 rounded-lg px-1 py-2 font-sans text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{backLabel}</span>
        </Link>
      </div>
      {children}
    </SiteShell>
  );
}
