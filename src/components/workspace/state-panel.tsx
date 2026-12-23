import { AlertTriangle, Inbox, Loader2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

type StateAction = ReactNode;

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className = "",
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: StateAction;
  secondaryAction?: StateAction;
  compact?: boolean;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-line bg-surface text-center ${
        compact ? "p-4" : "p-6 sm:p-8"
      } ${className}`}
    >
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10">
        <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-serif text-2xl text-foreground">{title}</h2>
      {description ? (
        <p className="mx-auto mt-2 max-w-md font-serif text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action || secondaryAction ? (
        <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:flex-row">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </section>
  );
}

export function ErrorState({
  title = "No se pudo cargar esta información",
  description = "Ha ocurrido un problema. Puedes intentarlo de nuevo.",
  onRetry,
  retryLabel = "Reintentar",
  compact = false,
  className = "",
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <section
      role="alert"
      className={`rounded-2xl border border-destructive/30 bg-destructive/5 text-center ${
        compact ? "p-4" : "p-6"
      } ${className}`}
    >
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-destructive/25 bg-surface">
        <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
      </span>
      <h2 className="mt-3 font-serif text-xl text-foreground">{title}</h2>
      <p className="mx-auto mt-1 max-w-md font-serif text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-destructive/40 bg-surface px-4 py-2.5 font-sans text-sm font-bold text-destructive transition-colors hover:bg-destructive/10"
        >
          {retryLabel}
        </button>
      ) : null}
    </section>
  );
}

export function LoadingState({
  label = "Cargando…",
  rows = 3,
  variant = "cards",
  className = "",
}: {
  label?: string;
  rows?: number;
  variant?: "cards" | "list" | "inline";
  className?: string;
}) {
  if (variant === "inline") {
    return (
      <p
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-2 font-sans text-sm text-muted-foreground ${className}`}
      >
        <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
        {label}
      </p>
    );
  }

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`rounded-2xl border border-line bg-surface p-4 ${className}`}
    >
      <p className="inline-flex items-center gap-2 font-sans text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
        {label}
      </p>
      <div className="mt-4 space-y-2">
        {Array.from({ length: rows }, (_, index) =>
          variant === "cards" ? (
            <div key={index} className="rounded-xl border border-line bg-background p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-1/3" />
              <Skeleton className="mt-3 h-3 w-full" />
            </div>
          ) : (
            <Skeleton key={index} className="h-11 w-full" />
          ),
        )}
      </div>
    </section>
  );
}
