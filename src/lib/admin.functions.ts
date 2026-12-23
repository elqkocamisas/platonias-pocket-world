import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { disciplineSchema, permissionSchema, questionSchema } from "./admin";
import { idSchema } from "./content";
import { ACADEMY_STATE_KEY } from "./academia/types";
import { normalizeDisciplineRow } from "./lagrange";

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("No tienes permisos de administración.");
}

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const [profiles, roles] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id, email, display_name, preferred_philosophy, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase.from("user_roles").select("user_id, role").eq("role", "admin").limit(1000),
    ]);
    if (profiles.error || roles.error) throw new Error("No se pudieron cargar los usuarios.");
    const admins = new Set(roles.data.map((role) => role.user_id));
    return profiles.data.map((profile) => ({ ...profile, isAdmin: admins.has(profile.id) }));
  });

export const adminSetPermission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => permissionSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const result = data.make_admin
      ? await context.supabase
          .from("user_roles")
          .upsert({ user_id: data.user_id, role: "admin" }, { onConflict: "user_id,role" })
      : await context.supabase
          .from("user_roles")
          .delete()
          .eq("user_id", data.user_id)
          .eq("role", "admin");
    if (result.error)
      throw new Error(
        "No se pudo cambiar el permiso: la cuenta de administrador global es única y debe quedar al menos una.",
      );
    return { ok: true };
  });

export const adminListQuestions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("oracle_questions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("No se pudieron cargar las preguntas.");
    return data;
  });

export const adminSaveQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => questionSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from("oracle_questions").update(values).eq("id", id)
      : await context.supabase.from("oracle_questions").insert(values);
    if (result.error) throw new Error("No se pudo guardar la pregunta.");
    return { ok: true };
  });

export const adminDeleteQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("oracle_questions").delete().eq("id", data);
    if (error) throw new Error("No se pudo eliminar la pregunta.");
    return { ok: true };
  });

export const adminListDisciplines = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("philosophies")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("No se pudieron cargar las disciplinas.");
    return data.map((row) => normalizeDisciplineRow(row));
  });

export const adminSaveDiscipline = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => disciplineSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const existing = await context.supabase
      .from("philosophies")
      .select("id")
      .eq("id", data.id)
      .maybeSingle();
    if (existing.error) throw new Error("No se pudo comprobar la disciplina.");
    const result = existing.data
      ? await context.supabase.from("philosophies").update(data).eq("id", data.id)
      : await context.supabase.from("philosophies").insert(data);
    if (result.error) throw new Error("No se pudo guardar la disciplina.");
    return { ok: true };
  });

export const adminDeleteDiscipline = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("philosophies").delete().eq("id", data);
    if (error) throw new Error("No se pudo eliminar la disciplina.");
    return { ok: true };
  });

export const adminListDialogues = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("saved_dialogues")
      .select("id, title, philosophy_id, turns, created_at, profiles(display_name, email)")
      .neq("philosophy_id", ACADEMY_STATE_KEY)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("No se pudieron cargar los diálogos.");
    return data;
  });

export const adminDeleteDialogue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("saved_dialogues").delete().eq("id", data);
    if (error) throw new Error("No se pudo eliminar el diálogo.");
    return { ok: true };
  });
