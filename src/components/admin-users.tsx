import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminListUsers, adminSetPermission } from "@/lib/admin.functions";
import { disciplineLabel } from "@/lib/lagrange";

export function AdminUsers() {
  const queryClient = useQueryClient();
  const listUsers = useServerFn(adminListUsers);
  const setPermission = useServerFn(adminSetPermission);
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => listUsers() });
  const mutation = useMutation({
    mutationFn: (data: { user_id: string; make_admin: boolean }) => setPermission({ data }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("Permiso de tutor actualizado.");
    },
    onError: (error) => toast.error(error.message),
  });

  if (users.isLoading)
    return <p className="mt-6 font-serif text-muted-foreground">Cargando usuarios…</p>;
  if (users.error) return <p className="mt-6 font-serif text-destructive">{users.error.message}</p>;

  return (
    <div className="mt-6 space-y-3">
      <p className="rounded-lg border border-gold/25 bg-gold/5 p-3 font-sans text-xs leading-relaxed text-gold">
        La cuenta de administrador global es única. Los tutores de cada centro se asignan en
        Administración · Centros.
      </p>
      {users.data?.map((user) => (
        <article key={user.id} className="rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="break-words font-serif text-lg text-foreground">
                {user.display_name || "Sin nombre"}
              </h3>
              <p className="break-all font-mono text-xs text-muted-foreground">{user.email}</p>
              <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                Área: {disciplineLabel(user.preferred_philosophy)}
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 font-mono text-[11px] ${user.isAdmin ? "border-gold/30 text-gold" : "border-line text-muted-foreground"}`}
            >
              {user.isAdmin ? "Tutor" : "Tutorado"}
            </span>
          </div>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ user_id: user.id, make_admin: !user.isAdmin })}
            className="mt-4 rounded-md border border-line px-3 py-2 font-mono text-xs text-foreground hover:border-gold/40 disabled:opacity-60"
          >
            {user.isAdmin ? "Quitar permiso de tutor" : "Hacer tutor"}
          </button>
        </article>
      ))}
    </div>
  );
}
