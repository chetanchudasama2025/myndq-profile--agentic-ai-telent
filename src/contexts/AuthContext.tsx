import React, { createContext, useContext, useEffect, useRef, useState, useMemo } from 'react';

type BackendUser = {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  phone?: string;
  password?: string | null;
  credit?: number;
};

type AuthContextType = {
  user: BackendUser | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getProfileMe: () => Promise<any>;
  getProfileById: (userId: string) => Promise<any>;
  getProfile: () => Promise<any>;
  createProfile: (profileData: any) => Promise<any>;
  updateProfile: (profileData: any) => Promise<any>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; message?: string }>;
  checkPassword: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<BackendUser | null>(null);
  const [loading, setLoading] = useState(true);
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;
  const didLoadRef = useRef(false);

  const loadUser = async () => {
    try {
      if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, { credentials: 'include' });
      if (res.ok) {
        const body = await res.json();
        setUser(body ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (didLoadRef.current) return;
    didLoadRef.current = true;
    void loadUser();
  }, [API_BASE_URL]);

  const signInWithGoogle = async () => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    window.location.href = `${API_BASE_URL}/api/auth/google`;
    // return Promise.resolve();
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/email/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Login failed');
      }
      loadUser()
      const data = await res.json();
      setUser(data.user);
    } catch (error) {
      console.error('Email login error:', error);
      throw error;
    }
  };

  const signOut = async () => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    } finally {
      setUser(null);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    const res = await fetch(`${API_BASE_URL}/api/auth/email/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({} as any));
      return { success: false, message: err?.error || 'Failed to change password' };
    }
    const body = await res.json().catch(() => ({}));
    return { success: true, message: (body as any)?.message };
  };

  const checkPassword = async (email: string, password: string) => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    const res = await fetch(`${API_BASE_URL}/api/auth/email/check-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({} as any));
      return { success: false, message: err?.error || 'Failed to set password' };
    }
    const body = await res.json().catch(() => ({}));
    return { success: true, message: (body as any)?.message };
  };

  const getProfileMe = async () => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    // Return cached user if already loaded
    if (user) return { user };
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load profile');
    const body = await res.json();
    return body;
  };

  const getProfileById = async (userId: string) => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    const res = await fetch(`${API_BASE_URL}/api/profile/${encodeURIComponent(userId)}`, { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load profile');
    return await res.json();
  };

  const createProfile = async (_: any) => {
    throw new Error('Not implemented on frontend. Use backend endpoint when available.');
  };

  const getProfile = async () => {
    if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
    const res = await fetch(`${API_BASE_URL}/api/profile`, { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load profile');
    return await res.json();
  };

  const updateProfile = async (_: any) => {
    throw new Error('Not implemented on frontend. Use backend endpoint when available.');
  };

  const value = useMemo(() => ({
    user,
    loading,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    getProfileMe,
    getProfileById,
    getProfile,
    createProfile,
    updateProfile,
    changePassword,
    checkPassword,
  }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};


