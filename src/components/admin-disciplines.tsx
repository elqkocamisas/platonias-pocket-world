import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  adminDeleteDiscipline,
  adminListDisciplines,
  adminSaveDiscipline,
} from "@/lib/admin.functions";
import type { disciplineSchema } from "@/lib/admin";
import type { z } from "zod";

type DisciplineInput = z.input<typeof disciplineSchema>;
const EMPTY: DisciplineInput = {
  id: "",
  name: "",
  scope: "",
  description: "",
  difficulty: "1-3",
  tension: "30%-80%",
  rules: [],
  active: true,
};

export function AdminDisciplines() {
  const queryClient = useQueryClient();
  const listDisciplines = useServerFn(adminListDisciplines);
  const saveDiscipline = useServerFn(adminSaveDiscipline);
  const deleteDiscipline = useServerFn(adminDeleteDiscipline);
  const [form, setForm] = useState<DisciplineInput>(EMPTY);
  const [rules, setRules] = useState("");
  const [editing, setEditing] = useState(false);
  const disciplines = useQuery({
    queryKey: ["admin-disciplines"],
    queryFn: () => listDisciplines(),
  });
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-disciplines"] });
    await queryClient.invalidateQueries({ queryKey: ["public-content"] });
  };
  const reset = () => {
    setForm(EMPTY);
    setRules("");
    setEditing(false);
  };
  const save = useMutation({
    mutationFn: (data: DisciplineInput) => saveDiscipline({ data }),
    onSuccess: async () => {
      await refresh();
      reset();
      toast.success("Disciplina guardada.");
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteDiscipline({ data: id }),
    onSuccess: async () => {
      await refresh();
      toast.success("Disciplina eliminada.");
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
          {editing ? "Editar disciplina" : "Nueva disciplina"}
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
              placeholder="ejemplo: comunicación"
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
        {disciplines.data?.map((discipline) => (
          <article key={discipline.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex justify-between gap-3">
              <h4 className="font-serif text-lg text-foreground">{discipline.name}</h4>
              <span className="font-mono text-[11px] text-muted-foreground">
                {discipline.active ? "Visible" : "Oculta"}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-gold">
              {discipline.id} · {discipline.scope}
            </p>
            <p className="mt-2 font-serif text-muted-foreground">{discipline.description}</p>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              {discipline.rules.join(" · ")}
            </p>
            <div className="mt-3 flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setForm({
                    id: discipline.id,
                    name: discipline.name,
                    scope: discipline.scope,
                    description: discipline.description,
                    difficulty: discipline.difficulty,
                    tension: discipline.tension,
                    rules: discipline.rules,
                    active: discipline.active,
                  });
                  setRules(discipline.rules.join(", "));
                  setEditing(true);
                }}
                className="font-mono text-xs text-gold"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(discipline.id)}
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
