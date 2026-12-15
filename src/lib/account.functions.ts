import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { profileSchema } from "./account";

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const [profile, role] = await Promise.all([
      context.supabase.from("profiles").select("display_name, preferred_philosophy").eq("id", context.userId).single(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    if (profile.error || role.error) throw new Error("No se pudo cargar tu cuenta.");
    return { profile: profile.data, isAdmin: role.data === true };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => profileSchema.parse(data))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { error } = await context.supabase.from("profiles").update(data).eq("id", context.userId);
    if (error) throw new Error("No se pudo guardar tu perfil.");
    return { ok: true };
  });