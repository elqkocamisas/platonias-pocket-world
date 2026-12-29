import { Link, useLocation } from "@tanstack/react-router";
import {
  Building2,
  CircleUserRound,
  GraduationCap,
  LibraryBig,
  MessagesSquare,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { PlatformTenantChip } from "@/components/platform/platform-tenant-chip";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { useAuth } from "@/lib/auth-context";
import { usePlatform } from "@/lib/platform/use-platform";
import type { PlatformRole } from "@/lib/platform/types";

export type WorkspacePath = "/sources" | "/dialogues" | "/aprender" | "/semantics" | "/admin";

export type WorkspaceNavItem = {
  to: WorkspacePath;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
  adminOnly?: boolean;
  search?: { seccion: "auditoria" };
};

export const WORKSPACE_TABS: readonly WorkspaceNavItem[] = [
  {
    to: "/sources",
    label: "Biblioteca",
    shortLabel: "Biblioteca",
    Icon: LibraryBig,
  },
  {
    to: "/dialogues",
    label: "Tutor",
    shortLabel: "Tutor",
    Icon: MessagesSquare,
  },
  {
    to: "/aprender",
    label: "Aprender",
    shortLabel: "Aprender",
    Icon: GraduationCap,
  },
  {
    to: "/semantics",
    label: "Mapa conceptual",
    shortLabel: "Mapa",
    Icon: Network,
  },
];

export const ADMIN_TAB: WorkspaceNavItem = {
  to: "/admin",
  label: "Administración",
  shortLabel: "Admin",
  Icon: ShieldCheck,
  adminOnly: true,
  search: { seccion: "auditoria" },
};

export function navigationForRole({
  isAdmin,
}: {
  isAdmin: boolean;
  role: PlatformRole | null;
}): WorkspaceNavItem[] {
  return isAdmin ? [...WORKSPACE_TABS, ADMIN_TAB] : [...WORKSPACE_TABS];
}

function isActive(pathname: string, to: WorkspacePath): boolean {
  if (to === "/sources") return pathname === "/sources";
  if (to === "/dialogues") {
    return ["/dialogues", "/lab", "/podcast"].some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
  }
  if (to === "/aprender") {
    return (
      pathname === "/aprender" ||
      pathname.startsWith("/aprender/") ||
      pathname === "/study" ||
      pathname.startsWith("/progress")
    );
  }
  if (to === "/semantics") {
    return pathname === "/semantics" || pathname === "/map";
  }
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function useNavigation() {
  const platform = usePlatform();
  return {
    platform,
    items: navigationForRole({ isAdmin: platform.isAdmin, role: platform.role }),
  };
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
  const { platform, items } = useNavigation();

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
        <Link
          to="/"
          aria-label="Lagrange Academia, inicio"
          className="flex min-w-0 items-center gap-2.5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl leading-none text-primary-foreground">
            λ
          </span>
          <span className={collapsed ? "sr-only" : "min-w-0"}>
            <span className="block font-serif text-[26px] font-semibold leading-none tracking-[-0.02em] text-foreground">
              lagrange
            </span>
            <span className="mt-1 block font-sans text-[9px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
              academia
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <p
          className={`px-3 pb-2 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground ${
            collapsed ? "sr-only" : ""
          }`}
        >
          Tu espacio
        </p>
        <ul className="space-y-1">
          {items.map(({ to, label, shortLabel, Icon, search }) => {
            const active = isActive(pathname, to);
            return (
              <li key={to}>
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
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-2 border-t border-line p-3">
        {collapsed ? (
          <Link
            to="/account"
            title={platform.tenant?.name ?? "Mi centro"}
            aria-label={platform.tenant?.name ?? "Mi centro"}
            className="flex min-h-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Building2 className="h-5 w-5 text-gold" aria-hidden="true" />
          </Link>
        ) : (
          <div className="px-1">
            <PlatformTenantChip />
            {!platform.tenant && platform.ready ? (
              <p className="mt-1 px-1 font-sans text-[11px] leading-relaxed text-muted-foreground">
                Sin centro asignado
              </p>
            ) : null}
          </div>
        )}

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          title={collapsed ? "Buscar" : undefined}
          aria-label="Buscar o ir a una sección"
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
          title={collapsed ? "Mi espacio" : undefined}
          className={`flex min-h-11 items-center rounded-xl font-sans text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          }`}
        >
          <CircleUserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>
            {session ? "Mi espacio" : "Entrar"}
          </span>
        </Link>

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
            {collapsed ? "Expandir" : "Contraer menú"}
          </span>
        </button>
      </div>
    </aside>
  );
}

export function WorkspaceBottomNav() {
  const { pathname } = useLocation();
  const { items } = useNavigation();

  return (
    <nav
      aria-label="Navegación principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-2xl">
        {items.map(({ to, label, shortLabel, Icon, search }) => {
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
