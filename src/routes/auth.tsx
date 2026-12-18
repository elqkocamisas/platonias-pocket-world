import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { SiteShell } from "@/components/site-shell";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

type AuthMode = "login" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect:
      typeof search["redirect"] === "string" &&
      search["redirect"].startsWith("/") &&
      !search["redirect"].startsWith("//")
        ? search["redirect"]
        : "/account",
  }),
  head: () => ({
    meta: [
      { title: "Acceso a tu cuenta · Lagrange Workspace" },
      {
        name: "description",
        content: "Entra con Google o correo para guardar tu perfil, tus diálogos y tus episodios.",
      },
      { property: "og:title", content: "Acceso a tu cuenta · Lagrange Workspace" },
      { property: "og:description", content: "Tu perfil y tus diálogos, siempre contigo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { session, loading } = useAuth();
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    if (!loading && session) void navigate({ to: redirect, replace: true });
  }, [loading, session, navigate, redirect]);

  const signInWithGoogle = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("No se pudo iniciar sesión con Google. Inténtalo de nuevo.");
      setBusy(false);
      return;
    }
    if (!result.redirected) setBusy(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error) toast.error("No se pudo enviar el correo de recuperación.");
      else toast.success("Revisa tu correo para restablecer la contraseña.");
      return;
    }
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { display_name: displayName.trim() },
        },
      });
      setBusy(false);
      if (error) toast.error("No se pudo crear la cuenta. Revisa los datos o prueba a entrar.");
      else if (!data.session) setConfirmationSent(true);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error("Correo o contraseña incorrectos, o correo sin confirmar.");
  };

  if (confirmationSent) {
    return (
      <SiteShell>
        <section className="mx-auto max-w-md pt-16 text-center">
          <h1 className="font-serif text-4xl text-foreground">Revisa tu correo</h1>
          <p className="mt-4 font-serif text-lg text-muted-foreground">
            Hemos enviado un enlace a <strong className="text-foreground">{email}</strong>.
            Confírmalo para activar tu cuenta.
          </p>
          <button
            type="button"
            onClick={() => {
              setConfirmationSent(false);
              setMode("login");
            }}
            className="mt-8 rounded-md border border-gold/30 px-4 py-2 font-mono text-xs text-gold"
          >
            Volver a entrar
          </button>
        </section>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-md pt-10">
        <p className="text-center font-mono text-[11px] uppercase tracking-widest text-gold">
          Tu espacio personal
        </p>
        <h1 className="mt-3 text-center font-serif text-4xl text-foreground">
          {mode === "signup"
            ? "Crear cuenta"
            : mode === "forgot"
              ? "Recuperar contraseña"
              : "Entrar en Lagrange"}
        </h1>
        <p className="mt-3 text-center font-serif text-lg text-muted-foreground">
          Guarda tu nombre, tus preferencias y tus diálogos.
        </p>

        {mode !== "forgot" ? (
          <div className="mt-8">
            <GoogleSignInButton onClick={() => void signInWithGoogle()} disabled={busy} />
            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="font-mono text-[11px] uppercase text-muted-foreground">
                o con correo
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>
          </div>
        ) : null}

        <form
          onSubmit={(event) => void submit(event)}
          className="space-y-4 rounded-xl border border-line bg-surface p-5"
        >
          {mode === "signup" ? (
            <label className="block font-mono text-xs text-muted-foreground">
              Nombre visible
              <input
                required
                maxLength={80}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
                autoComplete="name"
              />
            </label>
          ) : null}
          <label className="block font-mono text-xs text-muted-foreground">
            Correo electrónico
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
              autoComplete="email"
            />
          </label>
          {mode !== "forgot" ? (
            <label className="block font-mono text-xs text-muted-foreground">
              Contraseña
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
            </label>
          ) : null}
          <button
            disabled={busy}
            className="w-full rounded-md bg-primary px-4 py-3 font-mono text-xs font-medium text-primary-foreground disabled:opacity-60"
          >
            {busy
              ? "Un momento…"
              : mode === "signup"
                ? "Crear mi cuenta"
                : mode === "forgot"
                  ? "Enviar enlace"
                  : "Entrar"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setMode(mode === "signup" ? "login" : "signup")}
            className="text-gold hover:underline"
          >
            {mode === "signup" ? "Ya tengo cuenta" : "Crear una cuenta"}
          </button>
          {mode !== "forgot" ? (
            <button
              type="button"
              onClick={() => setMode("forgot")}
              className="text-muted-foreground hover:text-foreground"
            >
              He olvidado mi contraseña
            </button>
          ) : null}
          {mode === "forgot" ? (
            <button type="button" onClick={() => setMode("login")} className="text-gold">
              Volver a entrar
            </button>
          ) : null}
        </div>
      </section>
    </SiteShell>
  );
}
