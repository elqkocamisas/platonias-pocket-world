import { useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarClock,
  FilePlus2,
  ListChecks,
  MessagesSquare,
  Settings,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { navigationForRole, secondaryNavigationForRole } from "@/components/workspace-nav";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { usePlatform } from "@/lib/platform/use-platform";
import { useAuth } from "@/lib/auth-context";
import { isMasterEmail } from "@/lib/roles";

type CommandAction = {
  id: string;
  label: string;
  Icon: typeof BookOpen;
  to: string;
  search?: { vista?: "audio"; seccion?: string };
  hash?: string;
};

const ACTIONS: readonly CommandAction[] = [
  { id: "subir", label: "Subir fuente", Icon: FilePlus2, to: "/sources" },
  { id: "estudiar", label: "Estudiar", Icon: MessagesSquare, to: "/aprender/estudio" },
  { id: "examen", label: "Examen", Icon: ListChecks, to: "/aprender/examen" },
  { id: "repaso", label: "Repaso", Icon: CalendarClock, to: "/aprender/repaso" },
];

const ACCOUNT_ACTIONS: readonly CommandAction[] = [
  { id: "cuenta", label: "Cuenta", Icon: UserRound, to: "/account" },
  { id: "ajustes", label: "Seguridad", Icon: Settings, to: "/account", hash: "seguridad" },
  {
    id: "cuenta-maestra",
    label: "PaaS · Cuenta Maestra",
    Icon: ShieldCheck,
    to: "/admin",
    search: { seccion: "panel" },
  },
  {
    id: "distribucion",
    label: "Distribuir app",
    Icon: Smartphone,
    to: "/admin",
    search: { seccion: "distribucion" },
  },
];

export function WorkspaceCommand() {
  const { commandOpen, setCommandOpen } = useWorkspace();
  const platform = usePlatform();
  const { session } = useAuth();
  const navigate = useNavigate();
  const adminLabel = isMasterEmail(session?.user.email)
    ? "PaaS · Cuenta Maestra"
    : "PaaS · Administración";
  const primary = navigationForRole({ isAdmin: platform.isAdmin, role: platform.role });
  const secondary = secondaryNavigationForRole({
    isAdmin: platform.isAdmin,
    role: platform.role,
  });

  const go = (action: CommandAction) => {
    setCommandOpen(false);
    void navigate({
      to: action.to as never,
      ...(action.search ? { search: action.search as never } : {}),
      ...(action.hash ? { hash: action.hash } : {}),
    });
  };

  return (
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
      <CommandInput placeholder="Buscar" />
      <CommandList>
        <CommandEmpty>Sin resultados</CommandEmpty>
        <CommandGroup heading="Espacios">
          {primary.map((item) => (
            <CommandItem
              key={item.to}
              value={`${item.label} ${item.shortLabel}`}
              onSelect={() => {
                setCommandOpen(false);
                void navigate({
                  to: item.to,
                  ...(item.search ? { search: item.search as never } : {}),
                });
              }}
            >
              <item.Icon aria-hidden="true" />
              <span>{item.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Servicios">
          {secondary.map((item) => (
            <CommandItem
              key={item.to}
              value={`${item.label} ${item.shortLabel}`}
              onSelect={() => {
                setCommandOpen(false);
                void navigate({ to: item.to });
              }}
            >
              <item.Icon aria-hidden="true" />
              <span>{item.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Acciones">
          {ACTIONS.map((action) => (
            <CommandItem key={action.id} value={action.label} onSelect={() => go(action)}>
              <action.Icon aria-hidden="true" />
              <span>{action.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Cuenta">
          {ACCOUNT_ACTIONS.filter(
            (action) => !["cuenta-maestra", "distribucion"].includes(action.id) || platform.isAdmin,
          ).map((action) => {
            const label = action.id === "cuenta-maestra" ? adminLabel : action.label;
            return (
              <CommandItem key={action.id} value={label} onSelect={() => go(action)}>
                <action.Icon aria-hidden="true" />
                <span>{label}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
      <div className="flex items-center justify-end border-t px-3 py-2 font-mono text-[10px] text-muted-foreground">
        <CommandShortcut>⌘K</CommandShortcut>
      </div>
    </CommandDialog>
  );
}
