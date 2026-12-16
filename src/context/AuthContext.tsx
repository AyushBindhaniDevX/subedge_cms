import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setBearerToken } from '../lib/api';
import type { UserRole } from '../types/api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  clientId?: string;
  clientName?: string;
}

interface StoredSession {
  token: string;
  user: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  isClient: boolean;
  loginStaff: (params: { passcode: string; email?: string; role?: 'admin' | 'hr_ops' | 'staff' }) => Promise<void>;
  loginClient: (params: { email: string; passcode: string }) => Promise<void>;
  loginWithPortalToken: (portalToken: string) => Promise<void>;
  logout: () => void;
}

const STORAGE_KEY = 'subedge_cms_session';
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<StoredSession | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredSession;
      if (parsed?.token && parsed?.user) {
        setBearerToken(parsed.token);
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  const persistSession = useCallback(
    (next: StoredSession | null) => {
      setSession(next);
      if (next) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setBearerToken(next.token);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        setBearerToken(null);
      }
      qc.clear();
    },
    [qc],
  );

  const loginStaff = useCallback(
    async (params: { passcode: string; email?: string; role?: 'admin' | 'hr_ops' | 'staff' }) => {
      const res = await api.post<StoredSession>('/auth/staff-login', params);
      persistSession(res.data);
    },
    [persistSession],
  );

  const loginClient = useCallback(
    async (params: { email: string; passcode: string }) => {
      const res = await api.post<StoredSession>('/auth/client-login', params);
      persistSession(res.data);
    },
    [persistSession],
  );

  const loginWithPortalToken = useCallback(
    async (portalToken: string) => {
      const res = await api.post<StoredSession>('/auth/client-login', { portalToken });
      persistSession(res.data);
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    persistSession(null);
  }, [persistSession]);

  // Auto-exchange ?portalToken=... if client opens an invite link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const portalToken = params.get('portalToken');
    if (portalToken) {
      setLoading(true);
      loginWithPortalToken(portalToken)
        .then(() => {
          const url = new URL(window.location.href);
          url.searchParams.delete('portalToken');
          window.history.replaceState({}, '', url.pathname + url.search);
        })
        .catch(() => {
          // Handled on login page if token is invalid
        })
        .finally(() => setLoading(false));
    }
  }, [loginWithPortalToken]);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user || null,
        token: session?.token || null,
        loading,
        isAuthenticated: Boolean(session?.token),
        isClient: session?.user?.role === 'client',
        loginStaff,
        loginClient,
        loginWithPortalToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
