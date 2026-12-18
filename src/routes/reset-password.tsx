import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nueva contraseña · Lagrange Workspace" },
      {
        name: "description",
        content: "Establece una nueva contraseña para tu cuenta de Lagrange Workspace.",
      },
      { property: "og:title", content: "Nueva contraseña · Lagrange Workspace" },
      { property: "og:description", content: "Recupera el acceso a tu cuenta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setRecovery(params.get("type") === "recovery");
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== repeat) {
      toast.error("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error("No se pudo cambiar la contraseña. Abre de nuevo el enlace del correo.");
    else {
      toast.success("Contraseña actualizada.");
      void navigate({ to: "/account", replace: true });
    }
  };

  return (
    <SiteShell>
      <section className="mx-auto max-w-md pt-12">
        <h1 className="text-center font-serif text-4xl text-foreground">Nueva contraseña</h1>
        {recovery ? (
          <form
            onSubmit={(event) => void submit(event)}
            className="mt-8 space-y-4 rounded-xl border border-line bg-surface p-5"
          >
            <label className="block font-mono text-xs text-muted-foreground">
              Nueva contraseña
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
              />
            </label>
            <label className="block font-mono text-xs text-muted-foreground">
              Repetir contraseña
              <input
                required
                minLength={8}
                type="password"
                value={repeat}
                onChange={(event) => setRepeat(event.target.value)}
                autoComplete="new-password"
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
              />
            </label>
            <button
              disabled={busy}
              className="w-full rounded-md bg-primary px-4 py-3 font-mono text-xs text-primary-foreground disabled:opacity-60"
            >
              Guardar contraseña
            </button>
          </form>
        ) : (
          <div className="mt-8 rounded-xl border border-line bg-surface p-5 text-center">
            <p className="font-serif text-lg text-muted-foreground">
              Abre esta página desde el enlace de recuperación que recibiste por correo.
            </p>
            <Link
              to="/auth"
              search={{ redirect: "/account" }}
              className="mt-5 inline-block font-mono text-xs text-gold hover:underline"
            >
              Volver al acceso
            </Link>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
