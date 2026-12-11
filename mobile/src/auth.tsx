import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import { connectSocket, disconnectSocket } from './socket';
import { signOutRevenueCat, syncRevenueCatUser } from './purchases';
import type { User } from './types';

const TOKEN_KEY = 'rang.token';

type SignupInput = {
  name: string;
  username: string;
  email: string;
  password: string;
};

type AuthValue = {
  ready: boolean;
  token: string | null;
  user: User | null;
  onboarding: boolean;
  login: (username: string, password: string) => Promise<void>;
  signup: (input: SignupInput) => Promise<{ token: string; user: User }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  patchUser: (body: Record<string, unknown>) => Promise<User>;
  finishOnboarding: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [onboarding, setOnboarding] = useState(false);

  const applySession = useCallback(async (nextToken: string, nextUser: User, starting: boolean) => {
    await SecureStore.setItemAsync(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setOnboarding(starting);
    connectSocket(nextToken);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!stored) return;
        const me = await api<{ user: User }>('/api/auth/me', { token: stored });
        if (cancelled) return;
        setToken(stored);
        setUser(me.user);
        connectSocket(stored);
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user || !token) return;
    syncRevenueCatUser(user.id)
      .then(() => api('/api/users/me', { method: 'PATCH', token, body: { revenueCatAppUserId: user.id } }))
      .catch(() => undefined);
  }, [user?.id, token]);

  const login = useCallback(async (username: string, password: string) => {
    const result = await api<{ token: string; user: User }>('/api/auth/login', {
      body: { username, password },
    });
    await applySession(result.token, result.user, false);
  }, [applySession]);

  const signup = useCallback(async (input: SignupInput) => {
    const result = await api<{ token: string; user: User }>('/api/auth/signup', { body: input });
    await applySession(result.token, result.user, true);
    return result;
  }, [applySession]);

  const logout = useCallback(async () => {
    await signOutRevenueCat();
    disconnectSocket();
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
    setToken(null);
    setUser(null);
    setOnboarding(false);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    const me = await api<{ user: User }>('/api/auth/me', { token });
    setUser(me.user);
  }, [token]);

  const patchUser = useCallback(async (body: Record<string, unknown>) => {
    if (!token) throw new Error('Sign in first.');
    const result = await api<{ user: User }>('/api/users/me', { method: 'PATCH', token, body });
    setUser(result.user);
    return result.user;
  }, [token]);

  const finishOnboarding = useCallback(() => setOnboarding(false), []);

  return (
    <AuthContext.Provider value={{ ready, token, user, onboarding, login, signup, logout, refresh, patchUser, finishOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
