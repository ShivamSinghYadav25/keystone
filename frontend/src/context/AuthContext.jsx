import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import api, { tokenStore } from "../lib/api";
import { EP, call } from "../lib/endpoints";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => tokenStore.get());
  const [booting, setBooting] = useState(() => Boolean(tokenStore.get()));

  const fetchMe = useCallback(async () => {
    const { data } = await call(api, EP.auth.me);
    setUser(data);
    return data;
  }, []);

  useEffect(() => {
    let active = true;

    if (!token) {
      setUser(null);
      setBooting(false);
      return undefined;
    }

    setBooting(true);

    (async () => {
      try {
        const { data } = await call(api, EP.auth.me);
        if (active) setUser(data);
      } catch {
        tokenStore.clear();
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setBooting(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(
    async (email, password) => {
      const { data } = await call(api, EP.auth.login, {
        body: { email, password },
      });

      // The backend returns the raw JWT string.
      const jwt = typeof data === "string" ? data.trim() : data?.token;

      if (!jwt) {
        throw new Error("Login succeeded but no token was returned.");
      }

      tokenStore.set(jwt);
      setToken(jwt);

      const me = await fetchMe();
      return me;
    },
    [fetchMe]
  );

  const register = useCallback(
    async ({ firstName, lastName, email, password, phone }) => {
      const { data } = await call(api, EP.auth.register, {
        body: { firstName, lastName, email, password, phone },
      });

      if (data?.token) {
        tokenStore.set(data.token);
        setToken(data.token);
        await fetchMe();
      }

      return data;
    },
    [fetchMe]
  );

  const logout = useCallback(async () => {
    try {
      await call(api, EP.auth.logout);
    } catch {
      // Logging out locally must succeed even if the token was already dead.
    }
    tokenStore.clear();
    setToken(null);
    setUser(null);
  }, []);

  const role = user?.role ?? null;
  const permissions = user?.permissions ?? [];

  const hasRole = useCallback(
    (roles) => {
      if (!role) return false;
      const list = Array.isArray(roles) ? roles : [roles];
      return list.includes(role);
    },
    [role]
  );

  const can = useCallback(
    (required) => {
      if (!user) return false;
      if (required === undefined || required === null) return true;
      if (role === "ADMIN") return true;
      const list = Array.isArray(required) ? required : [required];
      if (list.length === 0) return true;
      return list.some((permission) => permissions.includes(permission));
    },
    [permissions, role, user]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      role,
      permissions,
      booting,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      fetchMe,
      hasRole,
      can,
      fullName:
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
        user?.email ||
        "",
    }),
    [
      user,
      token,
      role,
      permissions,
      booting,
      login,
      register,
      logout,
      fetchMe,
      hasRole,
      can,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}

export default AuthContext;
