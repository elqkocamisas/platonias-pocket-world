import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";

import type { Database } from "@/integrations/supabase/types";
import type { Filosofia, Pregunta } from "./lagrange";

export const getPublicContent = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, storage: undefined, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const [questionsResult, philosophiesResult] = await Promise.all([
    supabase.from("oracle_questions").select("axis, level, text, tension").eq("active", true).order("created_at").limit(100),
    supabase.from("philosophies").select("id, name, scope, description, difficulty, tension, rules").eq("active", true).order("created_at").limit(100),
  ]);

  if (questionsResult.error || philosophiesResult.error) {
    throw new Error("No se pudo cargar el contenido.");
  }

  const questions: Pregunta[] = questionsResult.data.map((question) => ({
    eje: question.axis,
    nivel: question.level,
    texto: question.text,
    tension: question.tension,
  }));
  const philosophies: Filosofia[] = philosophiesResult.data.map((philosophy) => ({
    id: philosophy.id,
    nombre: philosophy.name,
    ambito: philosophy.scope,
    descripcion: philosophy.description,
    dificultad: philosophy.difficulty,
    tension: philosophy.tension,
    reglas: philosophy.rules,
  }));

  return { questions, philosophies };
});

export const publicContentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
  staleTime: 60_000,
});
