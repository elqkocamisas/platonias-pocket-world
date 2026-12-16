import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import {
  grantLlmConsent,
  llmConsentStatus,
  llmHealth,
  revokeLlmConsent,
} from "@/lib/llm-gateway.functions";
import type { LlmHealth } from "./types";

export function useLlmSession(): { session: Session | null; loading: boolean } {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({
    session: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setState({ session: data.session, loading: false });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setState({ session, loading: false });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return state;
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return online;
}

export function useLlmHealth() {
  const { session, loading } = useLlmSession();
  const fetchHealth = useServerFn(llmHealth);

  return useQuery<LlmHealth>({
    queryKey: ["llm-health"],
    queryFn: () => fetchHealth(),
    enabled: !loading && Boolean(session),
    retry: false,
    staleTime: 30_000,
  });
}

export function useLlmConsent(documentId: string | null | undefined) {
  const { session, loading } = useLlmSession();
  const fetchStatus = useServerFn(llmConsentStatus);

  return useQuery<boolean>({
    queryKey: ["llm-consent", documentId ?? "none"],
    queryFn: async () => {
      if (!documentId) return false;
      const result = await fetchStatus({ data: [documentId] });
      return Boolean(result[documentId]);
    },
    enabled: !loading && Boolean(session) && Boolean(documentId),
    retry: false,
  });
}

export function useLlmConsentMap(documentIds: readonly string[]) {
  const { session, loading } = useLlmSession();
  const fetchStatus = useServerFn(llmConsentStatus);
  const ids = useMemo(() => [...new Set(documentIds)].sort(), [documentIds]);
  const key = ids.join("|");

  return useQuery<Record<string, boolean>>({
    queryKey: ["llm-consent", "map", key],
    queryFn: () => fetchStatus({ data: ids }),
    enabled: !loading && Boolean(session) && ids.length > 0,
    retry: false,
  });
}

export function useLlmConsentMutations() {
  const grant = useServerFn(grantLlmConsent);
  const revoke = useServerFn(revokeLlmConsent);
  return { grant, revoke };
}
