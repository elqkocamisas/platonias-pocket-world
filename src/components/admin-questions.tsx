import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { adminDeleteQuestion, adminListQuestions, adminSaveQuestion } from "@/lib/admin.functions";
import type { questionSchema } from "@/lib/admin";
import type { z } from "zod";

type QuestionInput = z.input<typeof questionSchema>;
const EMPTY: QuestionInput = { axis: "", level: 2, text: "", tension: 75, active: true };

export function AdminQuestions() {
  const queryClient = useQueryClient();
  const listQuestions = useServerFn(adminListQuestions);
  const saveQuestion = useServerFn(adminSaveQuestion);
  const deleteQuestion = useServerFn(adminDeleteQuestion);
  const [form, setForm] = useState<QuestionInput>(EMPTY);
  const questions = useQuery({ queryKey: ["admin-questions"], queryFn: () => listQuestions() });
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
    await queryClient.invalidateQueries({ queryKey: ["public-content"] });
  };
  const save = useMutation({
    mutationFn: (data: QuestionInput) => saveQuestion({ data }),
    onSuccess: async () => {
      await refresh();
      setForm(EMPTY);
      toast.success("Pregunta guardada.");
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteQuestion({ data: id }),
    onSuccess: async () => {
      await refresh();
      toast.success("Pregunta eliminada.");
    },
    onError: (error) => toast.error(error.message),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(form);
  };

  return (
    <div className="mt-6">
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-gold/25 bg-surface p-4">
        <h3 className="font-serif text-xl text-foreground">
          {form.id ? "Editar pregunta" : "Nueva pregunta"}
        </h3>
        <label className="block font-mono text-xs text-muted-foreground">
          Pregunta
          <textarea
            required
            minLength={3}
            maxLength={1000}
            value={form.text}
            onChange={(event) => setForm({ ...form, text: event.target.value })}
            className="mt-2 min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
          />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="col-span-2 font-mono text-xs text-muted-foreground">
            Eje
            <input
              required
              maxLength={80}
              value={form.axis}
              onChange={(event) => setForm({ ...form, axis: event.target.value })}
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-serif text-base text-foreground"
            />
          </label>
          <label className="font-mono text-xs text-muted-foreground">
            Nivel
            <input
              type="number"
              min={1}
              max={5}
              value={form.level}
              onChange={(event) => setForm({ ...form, level: Number(event.target.value) })}
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground"
            />
          </label>
          <label className="font-mono text-xs text-muted-foreground">
            Tensión %
            <input
              type="number"
              min={0}
              max={100}
              value={form.tension}
              onChange={(event) => setForm({ ...form, tension: Number(event.target.value) })}
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 font-mono text-xs text-foreground">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => setForm({ ...form, active: event.target.checked })}
          />{" "}
          Visible en Diálogos
        </label>
        <div className="flex gap-2">
          <button
            disabled={save.isPending}
            className="rounded-md bg-primary px-4 py-2 font-mono text-xs text-primary-foreground disabled:opacity-60"
          >
            Guardar
          </button>
          {form.id ? (
            <button
              type="button"
              onClick={() => setForm(EMPTY)}
              className="rounded-md border border-line px-4 py-2 font-mono text-xs text-foreground"
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-5 space-y-3">
        {questions.data?.map((question) => (
          <article key={question.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex justify-between gap-3 font-mono text-[11px] text-muted-foreground">
              <span className="text-gold">
                {question.axis} · Nivel {question.level}
              </span>
              <span>
                {question.active ? "Visible" : "Oculta"} · {question.tension}%
              </span>
            </div>
            <p className="mt-2 font-serif text-lg text-foreground">{question.text}</p>
            <div className="mt-3 flex gap-4">
              <button
                type="button"
                onClick={() =>
                  setForm({
                    id: question.id,
                    axis: question.axis,
                    level: question.level,
                    text: question.text,
                    tension: question.tension,
                    active: question.active,
                  })
                }
                className="font-mono text-xs text-gold"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(question.id)}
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
