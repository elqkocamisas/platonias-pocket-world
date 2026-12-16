import type { LlmGatewayFailure } from "@/lib/llm/types";

type FallbackNoticeProps = {
  failure: LlmGatewayFailure;
  onRetry?: () => void;
};

export function FallbackNotice({ failure, onRetry }: FallbackNoticeProps) {
  return (
    <div
      className="rounded-lg border border-gold/30 bg-gold/5 p-3"
      role="status"
      aria-live="polite"
    >
      <p className="font-serif text-sm text-foreground">{failure.error.message}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        Motivo: {failure.error.code}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 font-mono text-[11px] text-gold underline underline-offset-2"
        >
          Reintentar IA
        </button>
      ) : null}
    </div>
  );
}
