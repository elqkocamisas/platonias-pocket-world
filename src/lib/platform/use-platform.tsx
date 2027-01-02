import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/lib/auth-context";
import { getPlatformBootstrap } from "@/lib/platform.functions";
import { isMasterEmail } from "@/lib/roles";
import type { PlatformBootstrap, PlatformRole, TenantSummary } from "./types";

const TENANT_KEY = "lagrange.platform.tenant";

export type PlatformState = {
  loading: boolean;
  ready: boolean;
  missing: string[];
  error: string | null;
  isAdmin: boolean;
  role: PlatformRole | null;
  tenant: TenantSummary | null;
  tenants: TenantSummary[];
  setTenantId: (tenantId: string) => void;
  refresh: () => Promise<void>;
};

const EMPTY: PlatformState = {
  loading: false,
  ready: false,
  missing: [],
  error: null,
  isAdmin: false,
  role: null,
  tenant: null,
  tenants: [],
  setTenantId: () => undefined,
  refresh: async () => undefined,
};

const PlatformContext = createContext<PlatformState>(EMPTY);

function readStoredTenant(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage.getItem(TENANT_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function PlatformProvider({ children }: { children: ReactNode }) {
  const { session, loading: authLoading } = useAuth();
  const fetchBootstrap = useServerFn(getPlatformBootstrap);
  const [tenantId, setTenantIdState] = useState<string | undefined>(readStoredTenant);

  const query = useQuery({
    queryKey: ["platform-bootstrap", session?.user.id ?? "anonymous", tenantId ?? "default"],
    queryFn: () =>
      fetchBootstrap({
        data: tenantId ? { tenantId } : {},
      }),
    enabled: !authLoading && Boolean(session),
    retry: false,
    staleTime: 30_000,
  });

  const setTenantId = useCallback((next: string) => {
    setTenantIdState(next);
    try {
      window.localStorage.setItem(TENANT_KEY, next);
    } catch {
      // El selector sigue funcionando durante la sesión.
    }
  }, []);

  const bootstrap: PlatformBootstrap | undefined = query.data;

  useEffect(() => {
    if (!bootstrap?.isAdmin || bootstrap.tenants.length === 0) return;
    if (tenantId && bootstrap.tenants.some((tenant) => tenant.id === tenantId)) return;
    setTenantId(bootstrap.tenants[0]!.id);
  }, [bootstrap, tenantId, setTenantId]);

  const refresh = useCallback(async () => {
    await query.refetch();
  }, [query]);

  const value = useMemo<PlatformState>(() => {
    if (!session) {
      return { ...EMPTY, loading: false, error: null };
    }
    const isMaster = isMasterEmail(session.user.email);
    return {
      loading: authLoading || query.isLoading,
      ready: bootstrap?.ready === true,
      missing: bootstrap?.missing ?? [],
      error: query.error instanceof Error ? query.error.message : (bootstrap?.error ?? null),
      isAdmin: isMaster || (bootstrap?.isAdmin ?? false),
      role: isMaster ? "admin" : (bootstrap?.role ?? null),
      tenant: bootstrap?.tenant ?? null,
      tenants: bootstrap?.tenants ?? [],
      setTenantId,
      refresh,
    };
  }, [authLoading, bootstrap, query.error, query.isLoading, refresh, session, setTenantId]);

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformState {
  return useContext(PlatformContext);
}
