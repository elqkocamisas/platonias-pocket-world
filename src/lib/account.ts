import { z } from "zod";

import { FILOSOFIAS } from "./lagrange";

export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Escribe tu nombre.").max(80),
  preferred_philosophy: z.string().refine((id) => FILOSOFIAS.some((f) => f.id === id), "Elige una filosofía disponible."),
});