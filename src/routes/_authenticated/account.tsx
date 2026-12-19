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
import { dialogueTurnSchema } from "@/lib/content";
import { supabase } from "@/integrations/supabase/client";
import { clearPodcastSummaries } from "@/lib/podcast";
import { disciplineLabel } from "@/lib/lagrange";
import { useRagCorpus } from "@/lib/rag-store";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "Mi cuenta · Lagrange Workspace" },
      {
        name: "description",
        content: "Gestiona tu nombre, tu área preferida y tus diálogos guardados.",
      },
      { property: "og:title", content: "Mi cuenta · Lagrange Workspace" },
      { property: "og:description", content: "Tu perfil y tus diálogos privados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { session, loading: authLoading } = useAuth();
  const corpus = useRagCorpus();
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
        <p className="font-mono text-[11px] uppercase tracking-widest text-gold">
          Tu espacio personal
        </p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Mi cuenta</h1>
        <p className="mt-2 font-serif text-lg text-muted-foreground">
          {account.data?.profile.email ?? session?.user.email}
        </p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
          Versión {BUILD_INFO.version} · commit {BUILD_INFO.commit}
        </p>
      </section>

      {account.data?.isAdmin ? (
        <Link
          to="/admin"
          className="mt-6 inline-flex rounded-md border border-gold/30 bg-gold/10 px-4 py-2 font-mono text-xs text-gold hover:bg-gold/15"
        >
          Abrir administración
        </Link>
      ) : null}

      <form
        onSubmit={submit}
        className="mt-8 space-y-5 rounded-xl border border-line bg-surface p-5"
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

      <section className="mt-8 rounded-xl border border-line bg-surface p-5">
        <h2 className="font-serif text-2xl text-foreground">Seguridad</h2>
        <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
          Tu cuenta usa el correo{" "}
          <strong className="text-foreground">
            {account.data?.profile.email ?? session?.user.email}
          </strong>
          . Puedes cambiar la contraseña desde el enlace que te enviaremos.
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

      <section className="mt-8">
        <h2 className="font-serif text-2xl text-foreground">Diálogos guardados</h2>
        {dialogues.isLoading ? (
          <p className="mt-4 font-serif text-muted-foreground">Cargando diálogos…</p>
        ) : null}
        {dialogues.data?.length === 0 ? (
          <p className="mt-4 rounded-xl border border-line bg-surface p-5 font-serif text-muted-foreground">
            Todavía no has guardado ningún diálogo. Puedes hacerlo desde Diálogos.
          </p>
        ) : null}
        <div className="mt-4 space-y-3">
          {dialogues.data?.map((dialogue) => {
            const parsedTurns = dialogueTurnSchema.array().safeParse(dialogue.turns);
            return (
              <details key={dialogue.id} className="rounded-xl border border-line bg-surface p-4">
                <summary className="cursor-pointer font-serif text-lg text-foreground">
                  {dialogue.title}
                </summary>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {disciplineLabel(dialogue.philosophy_id)} ·{" "}
                  {new Date(dialogue.created_at).toLocaleDateString("es")}
                </p>
                {parsedTurns.success ? (
                  <ul className="mt-4 space-y-2">
                    {parsedTurns.data.map((turn, index) => (
                      <li
                        key={index}
                        className={`rounded-lg p-3 font-serif text-sm ${turn.autor === "tu" ? "bg-background text-foreground" : "bg-gold/5 text-gold"}`}
                      >
                        {turn.texto}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(dialogue.id)}
                  className="mt-4 font-mono text-xs text-destructive hover:underline"
                >
                  Eliminar diálogo
                </button>
              </details>
            );
          })}
        </div>
      </section>

      <DiagnosticPanel documents={corpus.documents} />

      <section className="mt-8 rounded-xl border border-destructive/40 bg-destructive/10 p-5">
        <h2 className="font-serif text-2xl text-foreground">Borrar mis datos</h2>
        <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
          Borra de este dispositivo las fuentes, la academia clásica, la semántica y los resúmenes
          de podcast. También elimina tu progreso de la academia online, tus consentimientos y tu
          cuota de IA en el servidor. Los diálogos guardados se eliminan uno a uno desde la lista
          superior.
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
