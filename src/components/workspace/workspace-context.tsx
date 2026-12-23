import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { RagCitation } from "@/lib/rag";

export type ActiveDocument = {
  id: string;
  name: string;
};

export type WorkspaceSnapshot = {
  document: ActiveDocument | null;
  concept: string | null;
  nextReviewAt: string | null;
};

type WorkspaceContextValue = WorkspaceSnapshot & {
  evidence: RagCitation | null;
  commandOpen: boolean;
  drawerOpen: boolean;
  setSnapshot: (snapshot: WorkspaceSnapshot) => void;
  openEvidence: (citation: RagCitation) => void;
  closeEvidence: () => void;
  setCommandOpen: (open: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
};

const EMPTY_SNAPSHOT: WorkspaceSnapshot = {
  document: null,
  concept: null,
  nextReviewAt: null,
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [evidence, setEvidence] = useState<RagCitation | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openEvidence = useCallback((citation: RagCitation) => setEvidence(citation), []);
  const closeEvidence = useCallback(() => setEvidence(null), []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      ...snapshot,
      evidence,
      commandOpen,
      drawerOpen,
      setSnapshot,
      openEvidence,
      closeEvidence,
      setCommandOpen,
      setDrawerOpen,
    }),
    [snapshot, evidence, commandOpen, drawerOpen, openEvidence, closeEvidence],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace debe usarse dentro de WorkspaceProvider.");
  return context;
}

export function useWorkspaceSync(input: WorkspaceSnapshot): void {
  const { setSnapshot } = useWorkspace();
  const documentId = input.document?.id ?? null;
  const documentName = input.document?.name ?? null;
  const concept = input.concept ?? null;
  const nextReviewAt = input.nextReviewAt ?? null;

  useEffect(() => {
    setSnapshot({
      document: documentId && documentName ? { id: documentId, name: documentName } : null,
      concept,
      nextReviewAt,
    });
  }, [concept, documentId, documentName, nextReviewAt, setSnapshot]);
}
