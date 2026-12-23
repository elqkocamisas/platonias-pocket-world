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
  LibraryBig,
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

const NAVIGATION: readonly CommandAction[] = [
  {
    id: "inicio",
    label: "Inicio",
    hint: "Siguiente paso y actividad",
    Icon: Home,
    to: "/",
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    hint: "Fuentes, mapa y audio",
    Icon: LibraryBig,
    to: "/sources",
  },
  {
    id: "tutor",
    label: "Tutor",
    hint: "Diálogo, laboratorio y podcast",
    Icon: MessagesSquare,
    to: "/dialogues",
  },
  {
    id: "estudio",
    label: "Estudio",
    hint: "Conceptos, preguntas y repaso",
    Icon: ListChecks,
    to: "/study",
  },
];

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
    label: "Abrir el mapa",
    hint: "Biblioteca · mapa",
    Icon: Network,
    to: "/map",
  },
  {
    id: "practicar",
    label: "Practicar una pregunta",
    hint: "Estudio",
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
    label: "Cuenta",
    hint: "Perfil y datos",
    Icon: UserRound,
    to: "/account",
  },
  {
    id: "ajustes",
    label: "Ajustes",
    hint: "Seguridad y privacidad",
    Icon: Settings,
    to: "/account",
    hash: "seguridad",
  },
  {
    id: "semantica",
    label: "IA semántica",
    hint: "Conceptos y preguntas con cita",
    Icon: Brain,
    to: "/semantics",
  },
  {
    id: "progreso",
    label: "Progreso",
    hint: "Repaso SM-2 y lagunas",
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
    label: "Auditoría",
    hint: "Fuentes pendientes del tutor superior",
    Icon: ShieldCheck,
    to: "/admin",
    search: { seccion: "auditoria" },
  },
];

export function WorkspaceCommand() {
  const { commandOpen, setCommandOpen, setDrawerOpen } = useWorkspace();
  const platform = usePlatform();
  const navigate = useNavigate();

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
      <CommandInput placeholder="Ir a una superficie o ejecutar una acción…" />
      <CommandList>
        <CommandEmpty>No hay acciones con ese nombre.</CommandEmpty>
        <CommandGroup heading="Superficies">
          {NAVIGATION.map((action) => (
            <CommandItem key={action.id} value={action.label} onSelect={() => go(action)}>
              <action.Icon aria-hidden="true" />
              <span>{action.label}</span>
              <span className="ml-auto truncate font-mono text-[10px] text-muted-foreground">
                {action.hint}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Acciones">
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
        <span>Busca, entra o empieza una tarea.</span>
        <CommandShortcut>⌘K</CommandShortcut>
      </div>
    </CommandDialog>
  );
}
