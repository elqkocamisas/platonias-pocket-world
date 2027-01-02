import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dialogueSchema, idSchema, profileSchema } from "./content";
import { ACADEMY_STATE_KEY } from "./academia/types";
import { isMasterEmail } from "./roles";

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const [profileResult, role] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("display_name, email, preferred_philosophy")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    if (profileResult.error || role.error) throw new Error("No se pudo cargar tu cuenta.");

    const claims = context.claims as {
      email?: string;
      user_metadata?: { display_name?: string };
    };
    const isMaster = isMasterEmail(claims.email);

    let profile = profileResult.data;
    if (!profile) {
      const email = claims.email ?? "";
      const displayName =
        claims.user_metadata?.display_name?.trim() || email.split("@")[0] || "Lector";
      const { error: createError } = await context.supabase.from("profiles").upsert(
        {
          id: context.userId,
          email,
          display_name: displayName.slice(0, 80),
          preferred_philosophy: "miedo",
        },
        { onConflict: "id" },
      );
      if (createError) throw new Error("No se pudo crear tu perfil.");
      profile = {
        display_name: displayName.slice(0, 80),
        email,
        preferred_philosophy: "miedo",
      };
    }

    return { profile, isAdmin: role.data === true || isMaster, isMaster };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => profileSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const discipline = await context.supabase
      .from("philosophies")
      .select("id")
      .eq("id", data.preferred_philosophy)
      .eq("active", true)
      .single();
    if (discipline.error) throw new Error("Elige una disciplina disponible.");
    const { error } = await context.supabase.from("profiles").update(data).eq("id", context.userId);
    if (error) throw new Error("No se pudo guardar tu perfil.");
    return { ok: true };
  });

export const getMyDialogues = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data, error } = await context.supabase
      .from("saved_dialogues")
      .select("id, title, philosophy_id, turns, created_at")
      .eq("user_id", context.userId)
      .neq("philosophy_id", ACADEMY_STATE_KEY)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("No se pudieron cargar tus diálogos.");
    return data;
  });

export const saveMyDialogue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => dialogueSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    if (data.philosophy_id === ACADEMY_STATE_KEY) {
      throw new Error("Ese identificador está reservado para el progreso de la academia.");
    }
    const { error } = await context.supabase.from("saved_dialogues").insert({
      user_id: context.userId,
      title: data.title,
      philosophy_id: data.philosophy_id,
      turns: data.turns,
    });
    if (error) throw new Error("No se pudo guardar el diálogo.");
    return { ok: true };
  });

export const deleteMyDialogue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { error } = await context.supabase
      .from("saved_dialogues")
      .delete()
      .eq("id", data)
      .eq("user_id", context.userId);
    if (error) throw new Error("No se pudo eliminar el diálogo.");
    return { ok: true };
  });
