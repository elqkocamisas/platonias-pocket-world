import { z } from "zod";

// Columnas históricas de Supabase: la interfaz las presenta como área y disciplina.
export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Escribe tu nombre.").max(80),
  preferred_philosophy: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Elige una disciplina disponible.")
    .max(80),
});

export const dialogueTurnSchema = z.object({
  autor: z.enum(["tu", "oraculo"]),
  texto: z.string().trim().min(1).max(4000),
});

export type DialogueTurn = z.infer<typeof dialogueTurnSchema>;

export const dialogueSchema = z.object({
  title: z.string().trim().min(1).max(160),
  philosophy_id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  turns: z.array(dialogueTurnSchema).min(2).max(200),
});

export const idSchema = z.string().uuid();
