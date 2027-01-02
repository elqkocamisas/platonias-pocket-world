import { Link, useLocation } from "@tanstack/react-router";
import {
  BookOpen,
  Building2,
  CircleUserRound,
  Download,
  Headphones,
  Home,
  LibraryBig,
  MessagesSquare,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  School,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { PlatformTenantChip } from "@/components/platform/platform-tenant-chip";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { useAuth } from "@/lib/auth-context";
import { usePlatform } from "@/lib/platform/use-platform";
import type { PlatformRole } from "@/lib/platform/types";
import { resolveAppRole, roleLabel } from "@/lib/roles";

export type WorkspacePath =
  | "/"
  | "/sources"
  | "/aprender"
  | "/academia"
  | "/dialogues"
  | "/semantics"
  | "/podcast"
  | "/admin";

export type WorkspaceNavItem = {
  to: WorkspacePath;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
  adminOnly?: boolean;
  search?: { seccion: "auditoria" | "panel" };
};

export const WORKSPACE_TABS: readonly WorkspaceNavItem[] = [
  { to: "/", label: "Inicio", shortLabel: "Inicio", Icon: Home },
  { to: "/sources", label: "Biblioteca", shortLabel: "Biblioteca", Icon: LibraryBig },
  { to: "/aprender", label: "Aprender", shortLabel: "Aprender", Icon: BookOpen },
  { to: "/academia", label: "Academia", shortLabel: "Academia", Icon: School },
];

export const WORKSPACE_SECONDARY: readonly WorkspaceNavItem[] = [
  { to: "/dialogues", label: "Tutor", shortLabel: "Tutor", Icon: MessagesSquare },
  { to: "/semantics", label: "Mapa", shortLabel: "Mapa", Icon: Network },
  { to: "/podcast", label: "Podcast", shortLabel: "Podcast", Icon: Headphones },
];

export const ADMIN_TAB: WorkspaceNavItem = {
  to: "/admin",
  label: "PaaS",
  shortLabel: "PaaS",
  Icon: ShieldCheck,
  adminOnly: true,
  search: { seccion: "panel" },
};

export function navigationForRole(_: {
  isAdmin: boolean;
  role: PlatformRole | null;
}): WorkspaceNavItem[] {
  return [...WORKSPACE_TABS];
}

export function secondaryNavigationForRole(_: {
  isAdmin: boolean;
  role: PlatformRole | null;
}): WorkspaceNavItem[] {
  return [...WORKSPACE_SECONDARY];
}

function isActive(pathname: string, to: WorkspacePath): boolean {
  if (to === "/") return pathname === "/";
  if (to === "/sources") return pathname === "/sources";
  if (to === "/academia") return pathname === "/academia" || pathname.startsWith("/academia/");
  if (to === "/dialogues") {
    return ["/dialogues", "/lab"].some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
  }
  if (to === "/podcast") return pathname === "/podcast";
  if (to === "/aprender") {
    return (
      pathname === "/aprender" ||
      pathname.startsWith("/aprender/") ||
      pathname === "/study" ||
      pathname.startsWith("/progress")
    );
  }
  if (to === "/semantics") return pathname === "/semantics" || pathname === "/map";
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function useNavigation() {
  const platform = usePlatform();
  return {
    platform,
    items: navigationForRole({ isAdmin: platform.isAdmin, role: platform.role }),
    secondary: secondaryNavigationForRole({ isAdmin: platform.isAdmin, role: platform.role }),
  };
}

function NavLink({
  item,
  collapsed,
  active,
}: {
  item: WorkspaceNavItem;
  collapsed: boolean;
  active: boolean;
}) {
  const { to, label, Icon, search } = item;
  return (
    <Link
      to={to}
      {...(search ? { search } : {})}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={`relative flex min-h-11 items-center rounded-xl font-sans text-sm font-semibold transition-colors ${
        collapsed ? "justify-center px-0" : "gap-3 px-3"
      } ${
        active
          ? "bg-secondary text-primary"
          : "text-muted-foreground hover:bg-accent hover:text-foreground"
      }`}
    >
      {active ? (
        <span
          className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary"
          aria-hidden="true"
        />
      ) : null}
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>{label}</span>
    </Link>
  );
}

export function WorkspaceSidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { pathname } = useLocation();
  const { session } = useAuth();
  const { setCommandOpen } = useWorkspace();
  const { platform, items, secondary } = useNavigation();
  const role = resolveAppRole({
    email: session?.user.email ?? null,
    isAdmin: platform.isAdmin,
    platformRole: platform.role,
    hasSession: Boolean(session),
  });
  const secondaryItems = secondary;
  const primaryItems = items;

  return (
    <aside
      aria-label="Navegación principal"
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <div
        className={`flex h-20 shrink-0 items-center border-b border-line ${
          collapsed ? "justify-center px-2" : "px-5"
        }`}
      >
        <Link to="/" aria-label="Lagrange, inicio" className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl leading-none text-primary-foreground">
            λ
          </span>
          <span className={collapsed ? "sr-only" : "min-w-0"}>
            <span className="block font-serif text-[26px] font-semibold leading-none tracking-[-0.02em] text-foreground">
              lagrange
            </span>
            <span className="mt-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-gold">
              Academia
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {primaryItems.map((item) => (
            <li key={item.to}>
              <NavLink item={item} collapsed={collapsed} active={isActive(pathname, item.to)} />
            </li>
          ))}
        </ul>

        {secondaryItems.length > 0 ? (
          <>
            <p
              className={`px-3 pb-2 pt-6 font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-muted-foreground ${
                collapsed ? "sr-only" : ""
              }`}
            >
              Servicios
            </p>
            <ul className="space-y-1">
              {secondaryItems.map((item) => (
                <li key={item.to}>
                  <NavLink item={item} collapsed={collapsed} active={isActive(pathname, item.to)} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </nav>

      <div className="space-y-2 border-t border-line p-3">
        {collapsed ? (
          <Link
            to="/account"
            title={platform.tenant?.name ?? "Cuenta"}
            aria-label={platform.tenant?.name ?? "Cuenta"}
            className="flex min-h-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Building2 className="h-5 w-5 text-gold" aria-hidden="true" />
          </Link>
        ) : (
          <div className="space-y-1 px-1">
            <PlatformTenantChip />
            <p className="px-2 font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-gold">
              {roleLabel(role)}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          title={collapsed ? "Buscar" : undefined}
          aria-label="Buscar"
          className={`flex min-h-11 w-full items-center rounded-xl font-sans text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          }`}
        >
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className={collapsed ? "sr-only" : ""}>Buscar</span>
          {!collapsed ? (
            <kbd className="ml-auto rounded border border-line bg-background px-1.5 py-0.5 font-mono text-[9px]">
              ⌘K
            </kbd>
          ) : null}
        </button>

        <Link
          to="/account"
          title={collapsed ? "Cuenta" : undefined}
          className={`flex min-h-11 items-center rounded-xl font-sans text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          }`}
        >
          <CircleUserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>
            {session ? "Cuenta" : "Entrar"}
          </span>
        </Link>

        <Link
          to="/instalar"
          title={collapsed ? "Instalar app" : undefined}
          className={`flex min-h-11 items-center rounded-xl font-sans text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          }`}
        >
          <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>Instalar app</span>
        </Link>

        {platform.isAdmin ? (
          <Link
            to="/admin"
            search={{ seccion: "panel" }}
            title={collapsed ? "Abrir consola PaaS" : undefined}
            className={`flex min-h-11 items-center rounded-xl border border-gold/25 bg-gold/5 font-sans text-sm font-semibold text-gold transition-colors hover:bg-gold/10 ${
              collapsed ? "justify-center px-0" : "gap-3 px-3"
            }`}
          >
            <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>
              PaaS · {role === "master" ? "Cuenta Maestra" : "Administración"}
            </span>
          </Link>
        ) : null}

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
          aria-expanded={!collapsed}
          className="flex min-h-11 w-full items-center justify-center rounded-xl border border-line text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
          <span className={collapsed ? "sr-only" : "ml-2 font-sans text-xs font-semibold"}>
            {collapsed ? "Expandir" : "Contraer"}
          </span>
        </button>
      </div>
    </aside>
  );
}

export function WorkspaceBottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navegación principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-2xl">
        {WORKSPACE_TABS.map(({ to, label, shortLabel, Icon, search }) => {
          const active = isActive(pathname, to);
          return (
            <li key={to} className="min-w-0 flex-1">
              <Link
                to={to}
                {...(search ? { search } : {})}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 font-sans text-[10px] font-bold transition-colors ${
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span
                  className={`h-0.5 w-6 rounded-full ${active ? "bg-primary" : "bg-transparent"}`}
                  aria-hidden="true"
                />
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-full truncate">{shortLabel}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function WorkspaceNav() {
  return <WorkspaceBottomNav />;
}
