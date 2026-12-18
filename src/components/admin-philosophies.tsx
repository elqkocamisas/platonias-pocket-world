import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  adminDeletePhilosophy,
  adminListPhilosophies,
  adminSavePhilosophy,
} from "@/lib/admin.functions";
import type { philosophySchema } from "@/lib/admin";
import type { z } from "zod";

type PhilosophyInput = z.input<typeof philosophySchema>;
const EMPTY: PhilosophyInput = {
  id: "",
  name: "",
  scope: "",
  description: "",
  difficulty: "1-3",
  tension: "30%-80%",
  rules: [],
  active: true,
};

export function AdminPhilosophies() {
  const queryClient = useQueryClient();
  const listPhilosophies = useServerFn(adminListPhilosophies);
  const savePhilosophy = useServerFn(adminSavePhilosophy);
  const deletePhilosophy = useServerFn(adminDeletePhilosophy);
  const [form, setForm] = useState<PhilosophyInput>(EMPTY);
  const [rules, setRules] = useState("");
  const [editing, setEditing] = useState(false);
  const philosophies = useQuery({
    queryKey: ["admin-philosophies"],
    queryFn: () => listPhilosophies(),
  });
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-philosophies"] });
    await queryClient.invalidateQueries({ queryKey: ["public-content"] });
  };
  const reset = () => {
    setForm(EMPTY);
    setRules("");
    setEditing(false);
  };
  const save = useMutation({
    mutationFn: (data: PhilosophyInput) => savePhilosophy({ data }),
    onSuccess: async () => {
      await refresh();
      reset();
      toast.success("Filosofía guardada.");
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deletePhilosophy({ data: id }),
    onSuccess: async () => {
      await refresh();
      toast.success("Filosofía eliminada.");
    },
    onError: (error) => toast.error(error.message),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({
      ...form,
      rules: rules
        .split(",")
        .map((rule) => rule.trim())
        .filter(Boolean),
    });
  };

  return (
    <div className="mt-6">
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-gold/25 bg-surface p-4">
        <h3 className="font-serif text-xl text-foreground">
          {editing ? "Editar filosofía" : "Nueva filosofía"}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block font-mono text-xs text-muted-foreground">
            Identificador
            <input
              required
              disabled={editing}
              pattern="[a-z0-9-]+"
              maxLength={80}
              value={form.id}
              onChange={(event) => setForm({ ...form, id: event.target.value })}
              placeholder="ejemplo: estoicismo"
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground disabled:opacity-60"
            />
          </label>
          <label className="block font-mono text-xs text-muted-foreground">
            Nombre
            <input
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
            />
          </label>
          <label className="block font-mono text-xs text-muted-foreground">
            Ámbito
            <input
              required
              maxLength={80}
              value={form.scope}
              onChange={(event) => setForm({ ...form, scope: event.target.value })}
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-mono text-xs text-muted-foreground">
              Dificultad
              <input
                required
                maxLength={20}
                value={form.difficulty}
                onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground"
              />
            </label>
            <label className="block font-mono text-xs text-muted-foreground">
              Tensión
              <input
                required
                maxLength={20}
                value={form.tension}
                onChange={(event) => setForm({ ...form, tension: event.target.value })}
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground"
              />
            </label>
          </div>
        </div>
        <label className="block font-mono text-xs text-muted-foreground">
          Descripción
          <textarea
            required
            maxLength={2000}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            className="mt-2 min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
          />
        </label>
        <label className="block font-mono text-xs text-muted-foreground">
          Reglas separadas por comas
          <input
            required
            value={rules}
            onChange={(event) => setRules(event.target.value)}
            placeholder="Exige evidencia, No tolera vaguedad"
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
          />
        </label>
        <label className="flex items-center gap-2 font-mono text-xs text-foreground">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => setForm({ ...form, active: event.target.checked })}
          />{" "}
          Disponible en Diálogos
        </label>
        <div className="flex gap-2">
          <button
            disabled={save.isPending}
            className="rounded-md bg-primary px-4 py-2 font-mono text-xs text-primary-foreground disabled:opacity-60"
          >
            Guardar
          </button>
          {editing ? (
            <button
              type="button"
              onClick={reset}
              className="rounded-md border border-line px-4 py-2 font-mono text-xs text-foreground"
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-5 space-y-3">
        {philosophies.data?.map((philosophy) => (
          <article key={philosophy.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex justify-between gap-3">
              <h4 className="font-serif text-lg text-foreground">{philosophy.name}</h4>
              <span className="font-mono text-[11px] text-muted-foreground">
                {philosophy.active ? "Visible" : "Oculta"}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-gold">
              {philosophy.id} · {philosophy.scope}
            </p>
            <p className="mt-2 font-serif text-muted-foreground">{philosophy.description}</p>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              {philosophy.rules.join(" · ")}
            </p>
            <div className="mt-3 flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setForm({
                    id: philosophy.id,
                    name: philosophy.name,
                    scope: philosophy.scope,
                    description: philosophy.description,
                    difficulty: philosophy.difficulty,
                    tension: philosophy.tension,
                    rules: philosophy.rules,
                    active: philosophy.active,
                  });
                  setRules(philosophy.rules.join(", "));
                  setEditing(true);
                }}
                className="font-mono text-xs text-gold"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(philosophy.id)}
                className="font-mono text-xs text-destructive"
              >
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
