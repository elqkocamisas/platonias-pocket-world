import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DiagnosticPanel } from "@/components/llm/diagnostic-panel";

const health = vi.fn();

vi.mock("@/components/llm/consent-panel", () => ({
  ConsentPanel: () => <div>Consentimiento</div>,
}));
vi.mock("@/lib/llm/hooks", () => ({
  useLlmHealth: () => health(),
  useLlmSession: () => ({ session: null, loading: false }),
  useOnlineStatus: () => true,
}));

describe("estados del panel de diagnóstico", () => {
  it("muestra la carga", () => {
    health.mockReturnValue({ isLoading: true, isError: false, data: undefined });
    render(<DiagnosticPanel documents={[]} />);
    expect(screen.getAllByText("Comprobando…").length).toBeGreaterThan(0);
  });

  it("muestra el error sin ocultar que sigue en el dispositivo", () => {
    health.mockReturnValue({ isLoading: false, isError: true, data: undefined });
    render(<DiagnosticPanel documents={[]} />);
    expect(screen.getByText(/No pudimos consultar el servidor/)).toBeInTheDocument();
    expect(screen.getAllByText("No disponible").length).toBeGreaterThan(0);
  });

  it("enumera las piezas que faltan del esquema", () => {
    health.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        serverVersion: "llm-gateway-v1",
        providerConfigured: false,
        modelCount: 0,
        dailyRequestLimit: 30,
        dailyCharLimit: 120_000,
        consentVersion: "2026-12-16-v1",
        schemaReady: false,
        schemaMissing: ["función consume_llm_quota"],
      },
    });
    render(<DiagnosticPanel documents={[]} />);
    expect(screen.getByText(/Pendiente: función consume_llm_quota/)).toBeInTheDocument();
  });
});
