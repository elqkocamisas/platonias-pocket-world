import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { AuthContext, type AuthState } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    let active = true;

    const apply = (session: Session | null) => {
      if (!active) return;
      setState({ session, loading: false });
    };

    const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session));
    void supabase.auth
      .getSession()
      .then(({ data: current }) => apply(current.session))
      .catch(() => apply(null));

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
