'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { solveAltchaChallenge } from '@/lib/altcha-client';

interface AppUser {
  id: string;
  email: string;
  name: string;
  company?: string;
  avatar?: string;
}

interface AppSession {
  access_token: string;
  user: AppUser;
}

interface AuthContextType {
  user: AppUser | null;
  session: AppSession | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string, company?: string) => Promise<{ success: boolean; error?: string }>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginWithToken: (token: string, targetRedirect?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

let inflightAuthCheck: Promise<AppUser | null> | null = null;

function fetchCurrentUser(): Promise<AppUser | null> {
  if (!inflightAuthCheck) {
    inflightAuthCheck = fetch('/api/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        return (data?.user as AppUser) || null;
      })
      .catch((err) => {
        console.error('Init auth error:', err);
        return null;
      })
      .finally(() => {
        // Keep the result coalesced only for concurrent mount calls.
        setTimeout(() => { inflightAuthCheck = null; }, 50);
      });
  }
  return inflightAuthCheck;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<AppSession | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const clearLegacyClientTokens = () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('auth-token');
    localStorage.removeItem('token');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_refresh_token');
  };

  // Check auth status on mount via httpOnly cookie (coalesced across concurrent mounts)
  useEffect(() => {
    let mounted = true;
    clearLegacyClientTokens();

    fetchCurrentUser().then((currentUser) => {
      if (!mounted) return;
      if (currentUser) {
        setUser(currentUser);
        // This sentinel prevents legacy localStorage tokens from being
        // reused. The API auth helper ignores it and uses the HttpOnly cookie.
        setSession({ access_token: 'cookie-session', user: currentUser });
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      let altcha: string | undefined;
      try {
        altcha = await solveAltchaChallenge();
      } catch {}

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...(altcha ? { altcha } : {}) }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }

      setUser(data.user);
      setSession({ access_token: 'cookie-session', user: data.user });
      return { success: true };
    } catch (err: any) {
      console.error('Sign in exception:', err);
      return { success: false, error: err.message || 'An error occurred during sign in' };
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, name: string, company?: string) => {
    try {
      let altcha: string | undefined;
      try {
        altcha = await solveAltchaChallenge();
      } catch {}

      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, company, ...(altcha ? { altcha } : {}) }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Sign up failed' };
      }

      setUser(data.user);
      setSession({ access_token: 'cookie-session', user: data.user });
      return { success: true };
    } catch (err: any) {
      console.error('Sign up exception:', err);
      return { success: false, error: err.message || 'An error occurred during sign up' };
    }
  }, []);

  const loginWithToken = useCallback(async (_token: string, targetRedirect = '/dashboard') => {
    try {
      setLoading(true);
      const safeRedirect =
        targetRedirect.startsWith('/') && !targetRedirect.startsWith('//') ? targetRedirect : '/dashboard';
      const res = await fetch('/api/auth/me', {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          setSession({ access_token: 'cookie-session', user: data.user });
          router.push(safeRedirect);
          return { success: true };
        }
      }
      return { success: false, error: 'Failed to verify session' };
    } catch (err: any) {
      console.error('Login with token error:', err);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [router]);

  const signOut = useCallback(async () => {
    const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    if (!response.ok) throw new Error('Unable to log out. Please retry.');
    clearLegacyClientTokens();
    setUser(null);
    setSession(null);
    router.push('/auth/login');
  }, [router]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          setSession({ access_token: 'cookie-session', user: data.user });
        }
      }
    } catch (err) {
      console.error('Refresh user error:', err);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    session,
    loading,
    signUp,
    signIn,
    loginWithToken,
    signOut,
    refreshUser,
  }), [user, session, loading, signUp, signIn, loginWithToken, signOut, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
