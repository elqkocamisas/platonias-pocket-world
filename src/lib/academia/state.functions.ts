import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { ACADEMY_CATALOG } from "./catalog";
import {
  EMPTY_ACADEMY_STATE,
  courseProgress,
  enrollInCourse,
  hasEnrollments,
  parseAcademyState,
} from "./progress";
import { ACADEMY_STATE_KEY, ACADEMY_STATE_TITLE, type AcademyState } from "./types";

type AcademyRow = {
  id: string;
  turns: unknown;
  updated_at: string;
};

function stateFromTurns(turns: unknown): AcademyState | null {
  if (!Array.isArray(turns) || turns.length === 0) return null;
  const first = turns[0];
  if (!first || typeof first !== "object" || !("state" in first)) return null;
  return parseAcademyState((first as { state: unknown }).state);
}

function turnsFromState(state: AcademyState) {
  return [{ type: "academy-state", state }];
}

async function findRow(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<AcademyRow | null> {
  const { data, error } = await supabase
    .from("saved_dialogues")
    .select("id, turns, updated_at")
    .eq("user_id", userId)
    .eq("philosophy_id", ACADEMY_STATE_KEY)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer el progreso de la academia.");
  return data as AcademyRow | null;
}

async function saveRow(
  supabase: SupabaseClient<Database>,
  userId: string,
  state: AcademyState,
  existing: AcademyRow | null,
): Promise<void> {
  const now = new Date().toISOString();
  const values = {
    title: ACADEMY_STATE_TITLE,
    philosophy_id: ACADEMY_STATE_KEY,
    turns: turnsFromState(state),
    updated_at: now,
  };
  const result = existing
    ? await supabase.from("saved_dialogues").update(values).eq("id", existing.id)
    : await supabase.from("saved_dialogues").insert({ ...values, user_id: userId });
  if (result.error) throw new Error("No se pudo guardar tu progreso en la nube.");
}

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("No tienes permisos de tutor.");
}

export const getAcademyState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const row = await findRow(context.supabase, context.userId);
    const stored = row ? stateFromTurns(row.turns) : null;
    if (stored) return { state: stored, persisted: true };

    const legacy = await context.supabase.auth.getUser();
    const raw = legacy.data.user?.user_metadata?.["academy"];
    const legacyState = raw ? parseAcademyState(raw) : EMPTY_ACADEMY_STATE;
    if (hasEnrollments(legacyState)) {
      await saveRow(context.supabase, context.userId, legacyState, row);
      try {
        await context.supabase.auth.updateUser({ data: { academy: null } });
      } catch {
        // La fila ya es la fuente de verdad; el metadato antiguo puede quedar como respaldo.
      }
      return { state: legacyState, persisted: true };
    }

    return { state: EMPTY_ACADEMY_STATE, persisted: false };
  });

export const saveAcademyState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ state: z.unknown() }).parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const state = parseAcademyState(data.state);
    const existing = await findRow(context.supabase, context.userId);
    await saveRow(context.supabase, context.userId, state, existing);
    return { ok: true };
  });

export const deleteAcademyState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { error } = await context.supabase
      .from("saved_dialogues")
      .delete()
      .eq("user_id", context.userId)
      .eq("philosophy_id", ACADEMY_STATE_KEY);
    if (error) throw new Error("No se pudo borrar tu progreso.");
    try {
      await context.supabase.auth.updateUser({ data: { academy: null } });
    } catch {
      // La fila borrada es suficiente para el flujo normal.
    }
    return { ok: true };
  });

export const adminListAcademyProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);

    const [profiles, rows] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id, email, display_name, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      context.supabase
        .from("saved_dialogues")
        .select("user_id, turns, updated_at")
        .eq("philosophy_id", ACADEMY_STATE_KEY)
        .limit(500),
    ]);
    if (profiles.error || rows.error)
      throw new Error("No se pudo cargar el progreso de los tutorados.");

    const byUser = new Map(rows.data.map((row) => [row.user_id, row]));
    return profiles.data.map((profile) => {
      const row = byUser.get(profile.id);
      const state = row ? (stateFromTurns(row.turns) ?? EMPTY_ACADEMY_STATE) : EMPTY_ACADEMY_STATE;
      const courses = ACADEMY_CATALOG.map((course) => {
        const progress = courseProgress(course, state);
        return progress.enrolled
          ? {
              id: course.id,
              title: course.title,
              level: course.level,
              completed: progress.completed,
              total: progress.total,
              percent: progress.percent,
              averageScore: progress.averageScore,
              completedAll: progress.completedAll,
            }
          : null;
      }).filter((course): course is NonNullable<typeof course> => course !== null);

      return {
        userId: profile.id,
        name: profile.display_name,
        email: profile.email,
        joinedAt: profile.created_at,
        hasState: Boolean(row),
        lastActivity: row?.updated_at ?? null,
        courses,
        completedCourses: courses.filter((course) => course.completedAll).length,
      };
    });
  });

export const adminAssignAcademyCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ user_id: z.string().uuid(), course_id: z.string().min(1).max(80) }).parse(data),
  )
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const course = ACADEMY_CATALOG.find((item) => item.id === data.course_id);
    if (!course) throw new Error("El curso no existe.");

    const existing = await findRow(context.supabase, data.user_id);
    if (!existing) {
      throw new Error(
        "El tutorado debe abrir la academia al menos una vez antes de asignarle un curso.",
      );
    }
    const state = stateFromTurns(existing.turns) ?? EMPTY_ACADEMY_STATE;
    await saveRow(context.supabase, data.user_id, enrollInCourse(state, course.id), existing);
    return { ok: true };
  });

export const adminResetAcademyProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ user_id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const existing = await findRow(context.supabase, data.user_id);
    if (existing) {
      await saveRow(context.supabase, data.user_id, EMPTY_ACADEMY_STATE, existing);
    }
    return { ok: true };
  });
