import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Check, Loader2, Plus, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PlatformExpedienteSheet } from "@/components/platform/platform-source-list";
import { adminListUsers } from "@/lib/admin.functions";
import { formatDate } from "@/lib/format";
import {
  assignPlatformMember,
  createPlatformTenant,
  listAuditQueue,
  listPlatformMembers,
  listPlatformTenants,
  removePlatformMember,
  reviewPlatformSource,
} from "@/lib/platform.functions";
import { SOURCE_STATUS_META, STATUS_TONE_CLASS } from "@/lib/platform/status";
import type { AuditQueueItem, PlatformMember, PlatformTenantAdmin } from "@/lib/platform/types";

function TenantCard({ tenant }: { tenant: PlatformTenantAdmin }) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg text-foreground">{tenant.name}</h3>
          <p className="font-mono text-[11px] text-muted-foreground">/{tenant.slug}</p>
        </div>
        <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          {tenant.memberCount} miembros
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-line bg-background p-2">
          <dt className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
            Fuentes
          </dt>
          <dd className="font-serif text-xl text-foreground">{tenant.sourceCount}</dd>
        </div>
        <div className="rounded-lg border border-line bg-background p-2">
          <dt className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
            Pendientes
          </dt>
          <dd className="font-serif text-xl text-gold">{tenant.pendingCount}</dd>
        </div>
        <div className="rounded-lg border border-line bg-background p-2">
          <dt className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
            Miembros
          </dt>
          <dd className="font-serif text-xl text-foreground">{tenant.memberCount}</dd>
        </div>
      </dl>
    </article>
  );
}

export function PlatformAdminCenters() {
  const queryClient = useQueryClient();
  const fetchTenants = useServerFn(listPlatformTenants);
  const fetchMembers = useServerFn(listPlatformMembers);
  const fetchUsers = useServerFn(adminListUsers);
  const createTenant = useServerFn(createPlatformTenant);
  const assignMember = useServerFn(assignPlatformMember);
  const removeMember = useServerFn(removePlatformMember);

  const [name, setName] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<"student" | "tutor">("student");

  const tenants = useQuery({ queryKey: ["platform-admin-tenants"], queryFn: () => fetchTenants() });
  const members = useQuery({ queryKey: ["platform-admin-members"], queryFn: () => fetchMembers() });
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => fetchUsers() });

  const create = useMutation({
    mutationFn: (value: string) => createTenant({ data: { name: value } }),
    onSuccess: async () => {
      setName("");
      await queryClient.invalidateQueries({ queryKey: ["platform-admin-tenants"] });
      await queryClient.invalidateQueries({ queryKey: ["platform-bootstrap"] });
      toast.success("Centro creado.");
    },
    onError: (error) => toast.error(error.message),
  });

  const assign = useMutation({
    mutationFn: () => assignMember({ data: { tenantId, userId, role } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["platform-admin-members"] });
      await queryClient.invalidateQueries({ queryKey: ["platform-admin-tenants"] });
      toast.success("Miembro asignado al centro.");
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (member: PlatformMember) =>
      removeMember({ data: { tenantId: member.tenantId, userId: member.userId } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["platform-admin-members"] });
      await queryClient.invalidateQueries({ queryKey: ["platform-admin-tenants"] });
      toast.success("Acceso al centro retirado.");
    },
    onError: (error) => toast.error(error.message),
  });

  const tenantName = new Map((tenants.data ?? []).map((tenant) => [tenant.id, tenant.name]));

  return (
    <div className="mt-6 space-y-6">
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
          <Plus className="h-4 w-4 text-gold" aria-hidden="true" />
          Nuevo centro
        </h2>
        <p className="mt-1 font-sans text-xs text-muted-foreground">
          Cada centro es un tenant aislado. El administrador global ve todos.
        </p>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim().length >= 2) create.mutate(name.trim());
          }}
        >
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nombre del centro"
            className="min-w-52 flex-1 rounded-md border border-line bg-background px-3 py-2 font-sans text-sm text-foreground outline-none focus:border-gold/50"
          />
          <button
            type="submit"
            disabled={create.isPending || name.trim().length < 2}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 font-mono text-xs font-medium text-primary-foreground disabled:opacity-60"
          >
            {create.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Crear centro
          </button>
        </form>
      </section>

      <section>
        <h2 className="flex items-center gap-2 font-serif text-xl text-foreground">
          <Building2 className="h-4 w-4 text-gold" aria-hidden="true" />
          Centros
        </h2>
        {tenants.isLoading ? (
          <p className="mt-3 font-serif text-sm text-muted-foreground">Cargando centros…</p>
        ) : tenants.error ? (
          <p className="mt-3 font-serif text-sm text-destructive">{tenants.error.message}</p>
        ) : (tenants.data ?? []).length === 0 ? (
          <p className="mt-3 font-serif text-sm text-muted-foreground">Todavía no hay centros.</p>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {(tenants.data ?? []).map((tenant) => (
              <TenantCard key={tenant.id} tenant={tenant} />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-serif text-xl text-foreground">Asignar miembro</h2>
        <p className="mt-1 font-sans text-xs text-muted-foreground">
          Un usuario pertenece a un centro. Los tutores acompañan; el administrador global audita.
        </p>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (tenantId && userId) assign.mutate();
          }}
        >
          <select
            value={tenantId}
            onChange={(event) => setTenantId(event.target.value)}
            className="rounded-md border border-line bg-background px-3 py-2 font-sans text-sm text-foreground"
            aria-label="Centro"
          >
            <option value="">Centro…</option>
            {(tenants.data ?? []).map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </select>
          <select
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            className="rounded-md border border-line bg-background px-3 py-2 font-sans text-sm text-foreground"
            aria-label="Usuario"
          >
            <option value="">Usuario…</option>
            {(users.data ?? []).map((user) => (
              <option key={user.id} value={user.id}>
                {user.display_name || user.email}
              </option>
            ))}
          </select>
          <select
            value={role}
            onChange={(event) => setRole(event.target.value === "tutor" ? "tutor" : "student")}
            className="rounded-md border border-line bg-background px-3 py-2 font-sans text-sm text-foreground"
            aria-label="Rol en el centro"
          >
            <option value="student">Alumno</option>
            <option value="tutor">Tutor</option>
          </select>
          <button
            type="submit"
            disabled={assign.isPending || !tenantId || !userId}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 font-mono text-xs font-medium text-primary-foreground disabled:opacity-60"
          >
            {assign.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Asignar
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-serif text-xl text-foreground">Miembros</h2>
        {members.isLoading ? (
          <p className="mt-3 font-serif text-sm text-muted-foreground">Cargando miembros…</p>
        ) : (members.data ?? []).length === 0 ? (
          <p className="mt-3 font-serif text-sm text-muted-foreground">
            Todavía no hay miembros asignados.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {(members.data ?? []).map((member) => (
              <li
                key={`${member.tenantId}:${member.userId}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-serif text-base text-foreground">
                    {member.displayName || member.email || member.userId}
                  </p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {tenantName.get(member.tenantId) ?? member.tenantId} · {member.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove.mutate(member)}
                  disabled={remove.isPending}
                  className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground hover:border-destructive/40 hover:text-destructive disabled:opacity-60"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function PlatformAuditQueue() {
  const queryClient = useQueryClient();
  const fetchQueue = useServerFn(listAuditQueue);
  const review = useServerFn(reviewPlatformSource);
  const [selected, setSelected] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const queue = useQuery({ queryKey: ["platform-audit-queue"], queryFn: () => fetchQueue() });

  const decide = async (item: AuditQueueItem, decision: "approved" | "rejected" | "reanalysis") => {
    setBusy(item.source.id);
    try {
      await review({
        data: {
          documentId: item.source.id,
          decision,
          ...(notes[item.source.id]?.trim() ? { notes: notes[item.source.id]!.trim() } : {}),
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["platform-audit-queue"] });
      await queryClient.invalidateQueries({ queryKey: ["platform-sources"] });
      await queryClient.invalidateQueries({ queryKey: ["platform-approved-questions"] });
      toast.success(
        decision === "approved"
          ? "Fuente aprobada y publicada."
          : decision === "rejected"
            ? "Fuente rechazada."
            : "Reanálisis solicitado.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la decisión.");
    } finally {
      setBusy(null);
    }
  };

  if (queue.isLoading) {
    return (
      <p className="mt-6 font-serif text-sm text-muted-foreground">Cargando cola de auditoría…</p>
    );
  }
  if (queue.error) {
    return <p className="mt-6 font-serif text-sm text-destructive">{queue.error.message}</p>;
  }
  if (!queue.data || queue.data.length === 0) {
    return (
      <p className="mt-6 rounded-xl border border-line bg-surface p-5 font-serif text-sm text-muted-foreground">
        No hay fuentes pendientes de auditoría.
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {queue.data.map((item) => {
        const meta = SOURCE_STATUS_META[item.source.status];
        return (
          <article key={item.source.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-widest text-gold">
                  {item.tenantName}
                </p>
                <h3 className="mt-1 truncate font-serif text-lg text-foreground">
                  {item.source.name}
                </h3>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {item.conceptCount} conceptos · {item.questionCount} preguntas ·{" "}
                  {formatDate(item.source.createdAt)}
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {item.lastReview
                    ? `Última revisión: ${item.lastReview.decision} · ${formatDate(item.lastReview.createdAt)}`
                    : "Sin revisión previa"}
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${STATUS_TONE_CLASS[meta.tone]}`}
              >
                {meta.label}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelected(item.source.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 font-mono text-[11px] text-foreground hover:border-gold/40 hover:text-gold"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Ver expediente
              </button>
              <button
                type="button"
                disabled={busy === item.source.id}
                onClick={() => void decide(item, "approved")}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] text-emerald-700 hover:bg-emerald-500/15 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Aprobar
              </button>
              <button
                type="button"
                disabled={busy === item.source.id}
                onClick={() => void decide(item, "rejected")}
                className="inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 font-mono text-[11px] text-destructive hover:bg-destructive/15 disabled:opacity-60"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Rechazar
              </button>
              <button
                type="button"
                disabled={busy === item.source.id}
                onClick={() => void decide(item, "reanalysis")}
                className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 bg-gold/10 px-2.5 py-1.5 font-mono text-[11px] text-gold hover:bg-gold/15 disabled:opacity-60"
              >
                Reanalizar
              </button>
            </div>

            <textarea
              value={notes[item.source.id] ?? ""}
              onChange={(event) =>
                setNotes((current) => ({ ...current, [item.source.id]: event.target.value }))
              }
              placeholder="Nota de auditoría (opcional)"
              rows={2}
              className="mt-3 w-full rounded-md border border-line bg-background px-3 py-2 font-sans text-sm text-foreground outline-none focus:border-gold/50"
            />
          </article>
        );
      })}

      <PlatformExpedienteSheet
        documentId={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
