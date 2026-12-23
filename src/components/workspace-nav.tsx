import { Link, useLocation } from "@tanstack/react-router";
import { GraduationCap, Home, LibraryBig, MessagesSquare, type LucideIcon } from "lucide-react";

type SurfacePath = "/" | "/sources" | "/dialogues" | "/study";

export const WORKSPACE_TABS: readonly { to: SurfacePath; label: string; Icon: LucideIcon }[] = [
  { to: "/", label: "Inicio", Icon: Home },
  { to: "/sources", label: "Biblioteca", Icon: LibraryBig },
  { to: "/dialogues", label: "Tutor", Icon: MessagesSquare },
  { to: "/study", label: "Estudio", Icon: GraduationCap },
];

function isActive(pathname: string, to: SurfacePath): boolean {
  if (to === "/") {
    return (
      pathname === "/" ||
      pathname === "/inicio" ||
      pathname === "/clasico" ||
      pathname.startsWith("/academia")
    );
  }
  if (to === "/sources") return pathname === "/sources" || pathname.startsWith("/map");
  if (to === "/dialogues") {
    return ["/dialogues", "/lab", "/podcast"].some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
  }
  return ["/study", "/progress", "/semantics"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function WorkspaceNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navegación principal"
      className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden"
    >
      {WORKSPACE_TABS.map(({ to, label, Icon }) => {
        const active = isActive(pathname, to);
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 font-sans text-sm font-semibold transition-colors ${
              active
                ? "bg-secondary text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
