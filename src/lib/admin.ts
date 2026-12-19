import { z } from "zod";

export const questionSchema = z.object({
  id: z.string().uuid().optional(),
  axis: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .transform((value) => value.toUpperCase()),
  level: z.number().int().min(1).max(5),
  text: z.string().trim().min(3).max(1000),
  tension: z.number().int().min(0).max(100),
  active: z.boolean(),
});

export const disciplineSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  name: z.string().trim().min(1).max(120),
  scope: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(2000),
  difficulty: z.string().trim().min(1).max(20),
  tension: z.string().trim().min(1).max(20),
  rules: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
  active: z.boolean(),
});

export const permissionSchema = z.object({
  user_id: z.string().uuid(),
  make_admin: z.boolean(),
});

export function canRemoveAdmin(adminUserIds: readonly string[], userId: string) {
  return !adminUserIds.includes(userId) || adminUserIds.length > 1;
}
