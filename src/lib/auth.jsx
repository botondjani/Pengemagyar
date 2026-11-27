import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, session: null, profile: null });

  useEffect(() => {
    let active = true;
    const load = async (session) => {
      if (!session) return active && setState({ loading: false, session: null, profile: null });
      const { data } = await supabase.from("pm_profiles").select("*").eq("id", session.user.id).maybeSingle();
      if (active) setState({ loading: false, session, profile: data });
    };
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") setTimeout(() => load(session), 0);
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  const refreshProfile = async () => {
    if (!state.session) return;
    const { data } = await supabase.from("pm_profiles").select("*").eq("id", state.session.user.id).maybeSingle();
    setState((s) => ({ ...s, profile: data }));
  };

  return <AuthCtx.Provider value={{ ...state, refreshProfile }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
