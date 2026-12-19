import { disciplineLabel } from "@/lib/lagrange";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminDeleteDialogue, adminListDialogues } from "@/lib/admin.functions";
import { dialogueTurnSchema } from "@/lib/content";

export function AdminDialogues() {
  const queryClient = useQueryClient();
  const listDialogues = useServerFn(adminListDialogues);
  const deleteDialogue = useServerFn(adminDeleteDialogue);
  const dialogues = useQuery({ queryKey: ["admin-dialogues"], queryFn: () => listDialogues() });
  const remove = useMutation({
    mutationFn: (id: string) => deleteDialogue({ data: id }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-dialogues"] });
      toast.success("Diálogo eliminado.");
    },
    onError: (error) => toast.error(error.message),
  });

  if (dialogues.isLoading)
    return <p className="mt-6 font-serif text-muted-foreground">Cargando diálogos…</p>;
  if (dialogues.data?.length === 0)
    return (
      <p className="mt-6 rounded-xl border border-line bg-surface p-5 font-serif text-muted-foreground">
        No hay diálogos guardados.
      </p>
    );

  return (
    <div className="mt-6 space-y-3">
      {dialogues.data?.map((dialogue) => {
        const turns = dialogueTurnSchema.array().safeParse(dialogue.turns);
        return (
          <details key={dialogue.id} className="rounded-xl border border-line bg-surface p-4">
            <summary className="cursor-pointer font-serif text-lg text-foreground">
              {dialogue.title}
            </summary>
            <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
              {dialogue.profiles?.display_name || "Sin nombre"} · {dialogue.profiles?.email} ·{" "}
              {disciplineLabel(dialogue.philosophy_id)}
            </p>
            {turns.success ? (
              <ul className="mt-4 space-y-2">
                {turns.data.map((turn, index) => (
                  <li
                    key={index}
                    className={`rounded-lg p-3 font-serif text-sm ${turn.autor === "tu" ? "bg-background text-foreground" : "bg-gold/5 text-gold"}`}
                  >
                    {turn.texto}
                  </li>
                ))}
              </ul>
            ) : null}
            <button
              type="button"
              onClick={() => remove.mutate(dialogue.id)}
              className="mt-4 font-mono text-xs text-destructive"
            >
              Eliminar diálogo
            </button>
          </details>
        );
      })}
    </div>
  );
}
