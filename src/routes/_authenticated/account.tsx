import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { DiagnosticPanel } from "@/components/llm/diagnostic-panel";
import { SiteShell } from "@/components/site-shell";
import { clearAcademyState } from "@/lib/academia/sync";
import { clearAcademyData } from "@/lib/academy-store";
import { useAuth } from "@/lib/auth-context";
import { BUILD_INFO } from "@/lib/build-info";
import {
  deleteMyDialogue,
  getAccount,
  getMyDialogues,
  updateProfile,
} from "@/lib/account.functions";
import { deleteMyLlmData } from "@/lib/llm-gateway.functions";
import { clearSemanticData } from "@/lib/semantics/store";
import { publicContentQuery } from "@/lib/content.functions";
import { PersonalDocuments } from "@/components/personal-documents";
import { PersonalDialogues } from "@/components/personal-dialogues";
import { PersonalActivity } from "@/components/personal-activity";
import { buildPersonalActivity } from "@/lib/personal-area";
import { useAcademy } from "@/lib/academia/use-academy";
import { useAcademyCatalog } from "@/lib/academia/use-academy-catalog";
import { supabase } from "@/integrations/supabase/client";
import { clearPodcastSummaries } from "@/lib/podcast";
import { disciplineLabel } from "@/lib/lagrange";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "Mi espacio · Lagrange Academia" },
      {
        name: "description",
        content: "Tu perfil, documentos, diálogos y actividad de aprendizaje en un mismo espacio.",
      },
      { property: "og:title", content: "Mi espacio · Lagrange Academia" },
      { property: "og:description", content: "Tu perfil, biblioteca y aprendizaje privado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { session, loading: authLoading } = useAuth();
  const corpus = useRagCorpus();
  const academy = useAcademy();
  const courses = useAcademyCatalog();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fetchAccount = useServerFn(getAccount);
  const fetchDialogues = useServerFn(getMyDialogues);
  const saveProfile = useServerFn(updateProfile);
  const removeDialogue = useServerFn(deleteMyDialogue);
  const deleteLlmData = useServerFn(deleteMyLlmData);
  const [displayName, setDisplayName] = useState("");
  const [discipline, setDiscipline] = useState("miedo");
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  const account = useQuery({
    queryKey: ["account"],
    queryFn: () => fetchAccount(),
    enabled: !authLoading && Boolean(session),
  });
  const dialogues = useQuery({
    queryKey: ["my-dialogues"],
    queryFn: () => fetchDialogues(),
    enabled: !authLoading && Boolean(session),
  });
  const content = useQuery({ ...publicContentQuery, enabled: !authLoading && Boolean(session) });

  useEffect(() => {
    if (account.data) {
      setDisplayName(account.data.profile.display_name);
      setDiscipline(account.data.profile.preferred_philosophy);
    }
  }, [account.data]);

  const profileMutation = useMutation({
    mutationFn: (data: { display_name: string; preferred_philosophy: string }) =>
      saveProfile({ data }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("Perfil guardado.");
    },
    onError: (error) => toast.error(error.message),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => removeDialogue({ data: id }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-dialogues"] });
      toast.success("Diálogo eliminado.");
    },
    onError: (error) => toast.error(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    profileMutation.mutate({ display_name: displayName, preferred_philosophy: discipline });
  };

  const wipeData = async () => {
    if (!confirmWipe) {
      setConfirmWipe(true);
      return;
    }
    setWiping(true);
    try {
      if (session?.user.id) clearPodcastSummaries(session.user.id);
      await Promise.all([
        corpus.clear(),
        clearAcademyData(),
        clearSemanticData(),
        session?.user.id ? clearAcademyState(session.user.id) : Promise.resolve(),
      ]);
      await queryClient.removeQueries({ queryKey: ["llm-consent"] });
      try {
        await deleteLlmData();
        toast.success("Datos locales y datos de IA del servidor borrados.");
      } catch {
        toast.error("Datos locales borrados; no se pudieron borrar los del servidor.");
      }
    } catch {
      toast.error("No se pudieron borrar todos los datos locales.");
    } finally {
      setWiping(false);
      setConfirmWipe(false);
    }
  };

  const signOut = async (scope: "local" | "global" = "local") => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut({ scope });
    await navigate({ to: "/auth", search: { redirect: "/account" }, replace: true });
  };

  const sendPasswordReset = async () => {
    const email = account.data?.profile.email ?? session?.user.email;
    if (!email) {
      toast.error("No se pudo leer el correo de tu cuenta.");
      return;
    }
    setResettingPassword(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setResettingPassword(false);
    if (error) toast.error("No se pudo enviar el enlace de cambio de contraseña.");
    else toast.success("Revisa tu correo para cambiar la contraseña.");
  };

  return (
    <SiteShell>
      <section className="pt-10">
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">Cuenta</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Mi espacio</h1>
        <p className="mt-2 font-serif text-lg text-muted-foreground">
          {account.data?.profile.email ?? session?.user.email}
        </p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
          Versión {BUILD_INFO.version} · commit {BUILD_INFO.commit}
        </p>
      </section>

      <nav aria-label="Accesos de mi espacio" className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/academia"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Mis cursos
        </Link>
        <Link
          to="/academia/progreso"
          className="rounded-lg border border-line px-4 py-2 text-sm font-semibold"
        >
          Mi progreso
        </Link>
        <Link
          to="/podcast"
          className="rounded-lg border border-line px-4 py-2 text-sm font-semibold"
        >
          Mis episodios
        </Link>
      </nav>
      {account.isError || dialogues.isError ? (
        <p role="alert" className="mt-4 text-destructive">
          No se pudieron cargar todos los datos de tu cuenta.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              void account.refetch();
              void dialogues.refetch();
            }}
          >
            Reintentar
          </button>
        </p>
      ) : null}

      {account.data?.isAdmin ? (
        <Link
          to="/admin"
          className="mt-6 inline-flex rounded-md border border-gold/30 bg-gold/10 px-4 py-2 font-mono text-xs text-gold hover:bg-gold/15"
        >
          Abrir administración
        </Link>
      ) : null}

      <form
        id="perfil"
        onSubmit={submit}
        className="mt-8 scroll-mt-40 space-y-5 rounded-xl border border-line bg-surface p-5"
      >
        <h2 className="font-serif text-2xl text-foreground">Nombre y preferencias</h2>
        <label className="block font-mono text-xs text-muted-foreground">
          Nombre visible
          <input
            required
            maxLength={80}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
          />
        </label>
        <label className="block font-mono text-xs text-muted-foreground">
          Área preferida
          <select
            value={discipline}
            onChange={(event) => setDiscipline(event.target.value)}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
          >
            {content.data?.disciplines.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
            {!content.data ? (
              <option value={discipline}>{disciplineLabel(discipline)}</option>
            ) : null}
          </select>
        </label>
        <button
          disabled={profileMutation.isPending || account.isLoading}
          className="rounded-md bg-primary px-4 py-2.5 font-mono text-xs text-primary-foreground disabled:opacity-60"
        >
          {profileMutation.isPending ? "Guardando…" : "Guardar cambios"}
        </button>
      </form>

      <section
        id="seguridad"
        className="mt-8 scroll-mt-40 rounded-xl border border-line bg-surface p-5"
      >
        <h2 className="font-serif text-2xl text-foreground">Seguridad</h2>
        <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
          Cambia la contraseña o cierra la sesión en todos tus dispositivos.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void sendPasswordReset()}
            disabled={resettingPassword}
            className="rounded-md border border-gold/30 px-4 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10 disabled:opacity-60"
          >
            {resettingPassword ? "Enviando…" : "Cambiar contraseña"}
          </button>
          <button
            type="button"
            onClick={() => void signOut("global")}
            className="rounded-md border border-line px-4 py-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Cerrar sesión en todos los dispositivos
          </button>
        </div>
      </section>

      <PersonalDocuments
        documents={corpus.documents}
        loading={corpus.loading}
        onToggle={corpus.toggle}
      />
      <PersonalDialogues
        dialogues={dialogues.data ?? []}
        loading={dialogues.isLoading}
        deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
        onDelete={(id) => deleteMutation.mutate(id)}
      />
      <PersonalActivity
        items={buildPersonalActivity({
          documents: corpus.documents,
          dialogues: dialogues.data ?? [],
          sessions: [],
          academyState: academy.state,
          courses,
        })}
        loading={corpus.loading || dialogues.isLoading || !academy.ready}
      />

      <DiagnosticPanel documents={corpus.documents} />

      <section
        id="datos"
        className="mt-8 scroll-mt-40 rounded-xl border border-destructive/40 bg-destructive/10 p-5"
      >
        <h2 className="font-serif text-2xl text-foreground">Borrar mis datos</h2>
        <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
          Borra fuentes, progreso, consentimientos y resúmenes de este dispositivo. Los diálogos se
          eliminan uno a uno.
        </p>
        <button
          type="button"
          onClick={() => void wipeData()}
          disabled={wiping}
          className="mt-4 rounded-md border border-destructive/50 px-4 py-2 font-mono text-xs text-destructive hover:bg-destructive/10 disabled:opacity-60"
        >
          {wiping
            ? "Borrando…"
            : confirmWipe
              ? "Confirmar: borrar todos mis datos"
              : "Borrar mis datos"}
        </button>
      </section>

      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-10 rounded-md border border-line px-4 py-2 font-mono text-xs text-muted-foreground hover:text-foreground"
      >
        Cerrar sesión
      </button>
    </SiteShell>
  );
}
