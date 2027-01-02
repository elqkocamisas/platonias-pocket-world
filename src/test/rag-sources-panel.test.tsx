import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { RagSourcesPanel } from "@/components/learning/rag-sources-panel";
import type { RagDocument } from "@/lib/rag";
import type { RagCorpus } from "@/lib/rag-store";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

vi.mock("@/components/source-uploader", () => ({
  SourceUploader: () => <div>Subir fuente</div>,
}));

function documentWith(id: string, name: string, active = true): RagDocument {
  return {
    id,
    name,
    kind: "texto",
    size: 100,
    chars: 100,
    addedAt: "2026-01-01T00:00:00.000Z",
    active,
    chunks: [],
  };
}

function corpusWith(documents: RagDocument[]): RagCorpus {
  const active = documents.filter((document) => document.active);
  return {
    documents,
    index: { chunks: [], terms: new Map(), lengths: [], avgLength: 0 },
    stats: {
      documents: documents.length,
      activeDocuments: active.length,
      chunks: active.length * 2,
      chars: active.length * 100,
    },
    loading: false,
    upload: null,
    addFiles: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
    toggle: vi.fn(),
  } as RagCorpus;
}

describe("panel de fuentes RAG", () => {
  it("muestra las fuentes activas y permite desactivarlas", () => {
    const corpus = corpusWith([
      documentWith("doc-1", "Apuntes de ética"),
      documentWith("doc-2", "Texto de Platón", false),
    ]);
    const onEnabledChange = vi.fn();
    render(<RagSourcesPanel corpus={corpus} enabled onEnabledChange={onEnabledChange} />);

    expect(screen.getByText("Apuntes de ética")).toBeInTheDocument();
    expect(screen.getByText("Texto de Platón")).toBeInTheDocument();
    expect(screen.getByText("1 fuente activa")).toBeInTheDocument();
    expect(screen.getByText("2 pasajes")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Texto de Platón"));
    expect(corpus.toggle).toHaveBeenCalledWith("doc-2");

    fireEvent.click(screen.getByRole("switch", { name: /RAG activo/ }));
    expect(onEnabledChange).toHaveBeenCalledWith(false);
  });

  it("avisa cuando hay documentos pero ninguna fuente activa", () => {
    const corpus = corpusWith([documentWith("doc-1", "Apuntes", false)]);
    render(<RagSourcesPanel corpus={corpus} enabled onEnabledChange={vi.fn()} />);

    expect(screen.getByText("Activa una fuente para usar RAG")).toBeInTheDocument();
  });

  it("ofrece subir una fuente cuando el corpus está vacío", () => {
    render(<RagSourcesPanel corpus={corpusWith([])} enabled onEnabledChange={vi.fn()} />);

    expect(screen.getByText("Sin fuentes")).toBeInTheDocument();
    expect(screen.getByText("Subir fuente")).toBeInTheDocument();
  });
});
