import { useNavigate } from "@tanstack/react-router";
import {
  AudioLines,
  Brain,
  CalendarClock,
  ChartNoAxesCombined,
  FilePlus2,
  FlaskConical,
  GraduationCap,
  Headphones,
  Home,
  ListChecks,
  MessagesSquare,
  Network,
  Settings,
  ShieldCheck,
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
import { navigationForRole } from "@/components/workspace-nav";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { usePlatform } from "@/lib/platform/use-platform";

type CommandAction = {
  id: string;
  label: string;
  hint: string;
  Icon: typeof Home;
  to: string;
  search?: { vista?: "audio"; seccion?: string };
  hash?: string;
};

const ACTIONS: readonly CommandAction[] = [
  {
    id: "subir",
    label: "Añadir una fuente",
    hint: "Biblioteca · lista",
    Icon: FilePlus2,
    to: "/sources",
  },
  {
    id: "audio",
    label: "Escuchar una fuente",
    hint: "Biblioteca · audio",
    Icon: AudioLines,
    to: "/sources",
    search: { vista: "audio" },
  },
  {
    id: "mapa",
    label: "Abrir el mapa de debate",
    hint: "Biblioteca · mapa",
    Icon: Network,
    to: "/map",
  },
  {
    id: "aprender",
    label: "Abrir Aprender",
    hint: "Tu recorrido de aprendizaje",
    Icon: GraduationCap,
    to: "/aprender",
  },
  {
    id: "examen",
    label: "Hacer el examen",
    hint: "Aprender · examen",
    Icon: ListChecks,
    to: "/aprender/examen",
  },
  {
    id: "repaso-aprender",
    label: "Repasar lo fallado",
    hint: "Aprender · repaso",
    Icon: CalendarClock,
    to: "/aprender/repaso",
  },
  {
    id: "progreso-aprender",
    label: "Ver mi progreso",
    hint: "Aprender · progreso",
    Icon: ChartNoAxesCombined,
    to: "/aprender/progreso",
  },
  {
    id: "practicar",
    label: "Practicar una pregunta",
    hint: "Estudio avanzado",
    Icon: ListChecks,
    to: "/study",
  },
  {
    id: "dialogo",
    label: "Iniciar un diálogo",
    hint: "Tutor · diálogo",
    Icon: MessagesSquare,
    to: "/dialogues",
  },
  {
    id: "laboratorio",
    label: "Abrir el laboratorio",
    hint: "Tutor · laboratorio",
    Icon: FlaskConical,
    to: "/lab",
  },
  {
    id: "podcast",
    label: "Escuchar el podcast",
    hint: "Tutor · podcast",
    Icon: Headphones,
    to: "/podcast",
  },
  {
    id: "cursos",
    label: "Ver cursos",
    hint: "Academia",
    Icon: GraduationCap,
    to: "/academia",
  },
];

const DRAWER_ACTIONS: readonly CommandAction[] = [
  {
    id: "cuenta",
    label: "Mi espacio",
    hint: "Perfil, fuentes y datos",
    Icon: UserRound,
    to: "/account",
  },
  {
    id: "ajustes",
    label: "Ajustes y privacidad",
    hint: "Seguridad y datos",
    Icon: Settings,
    to: "/account",
    hash: "seguridad",
  },
  {
    id: "semantica",
    label: "Mapa conceptual",
    hint: "Conceptos, relaciones y citas",
    Icon: Brain,
    to: "/semantics",
  },
  {
    id: "progreso",
    label: "Repaso",
    hint: "Lo que toca repasar",
    Icon: CalendarClock,
    to: "/progress",
  },
  {
    id: "actividad",
    label: "Ver progreso y actividad",
    hint: "Panel de repaso",
    Icon: ChartNoAxesCombined,
    to: "/progress",
  },
  {
    id: "auditoria",
    label: "Revisión de fuentes",
    hint: "Fuentes que esperan aprobación",
    Icon: ShieldCheck,
    to: "/admin",
    search: { seccion: "auditoria" },
  },
];

export function WorkspaceCommand() {
  const { commandOpen, setCommandOpen, setDrawerOpen } = useWorkspace();
  const platform = usePlatform();
  const navigate = useNavigate();
  const navItems = navigationForRole({ isAdmin: platform.isAdmin, role: platform.role });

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
      <CommandInput placeholder="Busca una sección o una acción…" />
      <CommandList>
        <CommandEmpty>No hay acciones con ese nombre.</CommandEmpty>
        <CommandGroup heading="Ir a">
          {navItems.map((item) => (
            <CommandItem
              key={item.to}
              value={`${item.label} ${item.shortLabel}`}
              onSelect={() => {
                setCommandOpen(false);
                void navigate({
                  to: item.to,
                  ...(item.search ? { search: item.search } : {}),
                });
              }}
            >
              <item.Icon aria-hidden="true" />
              <span>{item.label}</span>
              <span className="ml-auto truncate font-mono text-[10px] text-muted-foreground">
                {item.to === "/semantics"
                  ? "Conceptos y citas"
                  : item.to === "/admin"
                    ? "Centros y revisión"
                    : ""}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Acciones rápidas">
          {ACTIONS.map((action) => (
            <CommandItem
              key={action.id}
              value={`${action.label} ${action.hint}`}
              onSelect={() => go(action)}
            >
              <action.Icon aria-hidden="true" />
              <span>{action.label}</span>
              <span className="ml-auto truncate font-mono text-[10px] text-muted-foreground">
                {action.hint}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Tu espacio">
          {DRAWER_ACTIONS.filter((action) => action.id !== "auditoria" || platform.isAdmin).map(
            (action) => (
              <CommandItem
                key={action.id}
                value={`${action.label} ${action.hint}`}
                onSelect={() => {
                  if (action.id === "cuenta") {
                    setDrawerOpen(true);
                    setCommandOpen(false);
                    return;
                  }
                  go(action);
                }}
              >
                <action.Icon aria-hidden="true" />
                <span>{action.label}</span>
                <span className="ml-auto truncate font-mono text-[10px] text-muted-foreground">
                  {action.hint}
                </span>
              </CommandItem>
            ),
          )}
        </CommandGroup>
      </CommandList>
      <div className="flex items-center justify-between border-t px-3 py-2 font-mono text-[10px] text-muted-foreground">
        <span>Escribe para buscar o empezar una tarea.</span>
        <CommandShortcut>⌘K</CommandShortcut>
      </div>
    </CommandDialog>
  );
}
