import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Download,
  ExternalLink,
  GraduationCap,
  Headphones,
  Home,
  LibraryBig,
  LogIn,
  MessagesSquare,
  Network,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { useAuth } from "@/lib/auth-context";
import { usePlatform } from "@/lib/platform/use-platform";
import { useInstallPrompt } from "@/lib/pwa";
import { resolveAppRole, roleDescription, roleLabel } from "@/lib/roles";

const SPACES = [
  { label: "Inicio", to: "/" as const, Icon: Home },
  { label: "Biblioteca", to: "/sources" as const, Icon: LibraryBig },
  { label: "Aprender", to: "/aprender" as const, Icon: BookOpen },
  { label: "Academia", to: "/academia" as const, Icon: GraduationCap },
];

const SERVICES = [
  { label: "Tutor", to: "/dialogues" as const, Icon: MessagesSquare },
  { label: "Mapa", to: "/semantics" as const, Icon: Network },
  { label: "Podcast", to: "/podcast" as const, Icon: Headphones },
];

const ACCOUNT = [
  { label: "Cuenta", to: "/account" as const, Icon: UserRound },
  { label: "Seguridad", to: "/account" as const, hash: "seguridad", Icon: Settings },
];

function MenuLink({
  label,
  to,
  hash,
  Icon,
  onClick,
}: {
  label: string;
  to: string;
  hash?: string;
  Icon: typeof Home;
  onClick: () => void;
}) {
  return (
    <li>
      <Link
        to={to as never}
        {...(hash ? { hash } : {})}
        onClick={onClick}
        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-accent"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-background">
          <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
        </span>
        <span className="font-sans text-sm font-bold text-foreground">{label}</span>
      </Link>
    </li>
  );
}

export function WorkspaceDrawer() {
  const { drawerOpen, setDrawerOpen, setCommandOpen } = useWorkspace();
  const { session } = useAuth();
  const platform = usePlatform();
  const { canInstall, installed, install } = useInstallPrompt();
  const role = resolveAppRole({
    email: session?.user.email ?? null,
    isAdmin: platform.isAdmin,
    platformRole: platform.role,
    hasSession: Boolean(session),
  });
  const close = () => setDrawerOpen(false);

  return (
    <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" className="w-[min(92vw,23rem)] overflow-y-auto p-0">
        <div className="flex min-h-full flex-col">
          <SheetHeader className="border-b border-line bg-secondary/40 p-5 text-left">
            <SheetTitle className="font-serif text-3xl">App de estudio</SheetTitle>
            <SheetDescription className="font-sans text-sm text-muted-foreground">
              {session?.user.email ?? "Invitado"} · recorrido independiente de la PaaS
            </SheetDescription>
            <p className="mt-2 font-sans text-[10px] font-bold uppercase tracking-widest text-gold">
              {platform.tenant ? `${platform.tenant.name} · ` : ""}
              {roleLabel(role)}
            </p>
            <p className="mt-1 font-sans text-xs text-muted-foreground">{roleDescription(role)}</p>
            {!session ? (
              <Link
                to="/account"
                onClick={close}
                className="mt-3 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-primary px-3 py-2 font-sans text-xs font-bold text-primary-foreground"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar
              </Link>
            ) : null}
          </SheetHeader>

          <nav aria-label="Menú principal" className="flex-1 p-3">
            <p className="px-3 pb-1 pt-2 font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Espacios
            </p>
            <ul className="space-y-1">
              {SPACES.map((item) => (
                <MenuLink key={item.to} {...item} onClick={close} />
              ))}
            </ul>

            <p className="px-3 pb-1 pt-5 font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Servicios
            </p>
            <ul className="space-y-1">
              {SERVICES.map((item) => (
                <MenuLink key={item.to} {...item} onClick={close} />
              ))}
            </ul>

            <p className="px-3 pb-1 pt-5 font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Cuenta
            </p>
            <ul className="space-y-1">
              {ACCOUNT.map((item) => (
                <MenuLink key={item.label} {...item} onClick={close} />
              ))}
              {platform.isAdmin ? (
                <li>
                  <Link
                    to="/admin"
                    search={{ seccion: "panel" }}
                    onClick={close}
                    className="flex min-h-11 items-center gap-3 rounded-xl border border-gold/25 bg-gold/5 px-3 py-3 text-gold transition-colors hover:bg-gold/10"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/25 bg-background">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-sans text-sm font-bold">
                      PaaS · {role === "master" ? "Cuenta Maestra" : "Administración"}
                    </span>
                  </Link>
                </li>
              ) : null}
            </ul>

            <button
              type="button"
              onClick={() => {
                close();
                setCommandOpen(true);
              }}
              className="mt-5 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-background">
                <Search className="h-4 w-4 text-gold" aria-hidden="true" />
              </span>
              <span className="font-sans text-sm font-bold text-foreground">Buscar</span>
            </button>
          </nav>

          <div className="border-t border-line p-4">
            {!installed && canInstall ? (
              <button
                type="button"
                onClick={() => void install()}
                className="mb-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Instalar la app
              </button>
            ) : null}
            <Link
              to="/instalar"
              onClick={close}
              className="mb-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 font-sans text-xs font-bold text-foreground transition-colors hover:bg-accent"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Instalar o descargar
            </Link>
            {platform.isAdmin ? (
              <Link
                to="/paas"
                onClick={close}
                className="mb-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-gold/30 bg-gold/5 px-3 py-2.5 font-sans text-xs font-bold text-gold transition-colors hover:bg-gold/10"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Portal PaaS
              </Link>
            ) : null}
            <div className="flex flex-wrap gap-x-4 gap-y-2 font-sans text-[11px] font-semibold text-muted-foreground">
              <Link to="/privacidad" onClick={close} className="hover:text-primary">
                Privacidad
              </Link>
              <Link to="/terminos" onClick={close} className="hover:text-primary">
                Términos
              </Link>
              <Link
                to="/clasico"
                onClick={close}
                className="inline-flex items-center gap-1 hover:text-primary"
              >
                Clásico
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
