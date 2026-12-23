import { Link, useLocation } from "@tanstack/react-router";
import {
  CircleUserRound,
  GraduationCap,
  Home,
  LibraryBig,
  MessagesSquare,
  type LucideIcon,
} from "lucide-react";

type NavPath =
  | "/"
  | "/academia"
  | "/academia/progreso"
  | "/map"
  | "/sources"
  | "/study"
  | "/progress"
  | "/semantics"
  | "/dialogues"
  | "/podcast"
  | "/lab"
  | "/account";

type NavItem = {
  label: string;
  to: NavPath;
  hash?: string;
};

type WorkspaceSection = {
  id: string;
  label: string;
  to: NavPath;
  Icon: LucideIcon;
  match: (pathname: string) => boolean;
  items: readonly NavItem[];
};

const inPaths = (pathname: string, paths: readonly string[]) =>
  paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

const WORKSPACE_SECTIONS: readonly WorkspaceSection[] = [
  {
    id: "inicio",
    label: "Inicio",
    to: "/",
    Icon: Home,
    match: (pathname) => pathname === "/" || pathname === "/inicio" || pathname === "/clasico",
    items: [
      { label: "Itinerarios", to: "/", hash: "itinerarios" },
      { label: "Cursos destacados", to: "/", hash: "cursos" },
    ],
  },
  {
    id: "cursos",
    label: "Cursos",
    to: "/academia",
    Icon: GraduationCap,
    match: (pathname) => pathname.startsWith("/academia"),
    items: [
      { label: "Catálogo", to: "/academia" },
      { label: "Mi progreso", to: "/academia/progreso" },
      { label: "Mapa", to: "/map" },
    ],
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    to: "/sources",
    Icon: LibraryBig,
    match: (pathname) => inPaths(pathname, ["/sources", "/study", "/progress", "/semantics"]),
    items: [
      { label: "Fuentes", to: "/sources" },
      { label: "Estudio", to: "/study" },
      { label: "Progreso", to: "/progress" },
      { label: "IA semántica", to: "/semantics" },
    ],
  },
  {
    id: "tutor",
    label: "Tutor",
    to: "/dialogues",
    Icon: MessagesSquare,
    match: (pathname) => inPaths(pathname, ["/dialogues", "/podcast", "/lab"]),
    items: [
      { label: "Diálogos", to: "/dialogues" },
      { label: "Podcast", to: "/podcast" },
      { label: "Laboratorio", to: "/lab" },
    ],
  },
  {
    id: "espacio",
    label: "Mi espacio",
    to: "/account",
    Icon: CircleUserRound,
    match: (pathname) => pathname.startsWith("/account") || pathname.startsWith("/admin"),
    items: [
      { label: "Perfil", to: "/account", hash: "perfil" },
      { label: "Seguridad", to: "/account", hash: "seguridad" },
      { label: "Diálogos", to: "/account", hash: "dialogos" },
      { label: "Datos", to: "/account", hash: "datos" },
    ],
  },
];

function itemIsActive(pathname: string, hash: string | undefined, item: NavItem, index: number) {
  if (pathname !== item.to) return false;
  const currentHash = (hash ?? "").replace(/^#/, "");
  if (item.hash) return currentHash === item.hash || (currentHash === "" && index === 0);
  return currentHash === "" && index === 0;
}

export function WorkspaceNav() {
  const { pathname, hash } = useLocation();
  const active = WORKSPACE_SECTIONS.find((section) => section.match(pathname));

  return (
    <div className="border-t border-line/70">
      <div className="mx-auto max-w-7xl px-3 sm:px-8">
        <nav
          aria-label="Navegación principal"
          className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {WORKSPACE_SECTIONS.map(({ id, label, to, Icon }) => {
            const current = active?.id === id;
            return (
              <Link
                key={id}
                to={to}
                aria-current={current ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 font-sans text-sm font-semibold transition-colors ${
                  current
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

        {active ? (
          <nav
            aria-label={`Sección: ${active.label}`}
            className="flex gap-1 overflow-x-auto border-t border-line/60 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {active.items.map((item, index) => {
              const current = itemIsActive(pathname, hash, item, index);
              return (
                <Link
                  key={`${item.to}-${item.hash ?? item.label}`}
                  to={item.to}
                  {...(item.hash ? { hash: item.hash } : {})}
                  aria-current={current ? "page" : undefined}
                  className={`shrink-0 rounded-full px-3 py-1 font-sans text-xs font-semibold transition-colors ${
                    current
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
