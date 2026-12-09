import { createContext, useContext, useState } from 'react';
import { signInApi, signUpApi } from '../services/api';

const AuthContext = createContext(null);

const USER_STORAGE_KEY = 'vem_auth_user';
const TOKEN_STORAGE_KEY = 'vem_auth_token';

function readSavedUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readSavedUser());

  function saveSession(nextUser, token) {
    setUser(nextUser);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  }

  async function signIn(credentials) {
    const data = await signInApi(credentials);
    saveSession(data.user, data.token);
    return data.user;
  }

  async function signUp(payload) {
    const data = await signUpApi(payload);
    saveSession(data.user, data.token);
    return data.user;
  }

  function continueAsGuest() {
    const guestUser = {
      id: 'guest-visitor',
      name: 'Guest Visitor',
      email: '',
      role: 'visitor',
      isGuest: true,
    };
    saveSession(guestUser, null);
  }

  function linkStallToUser(stallId) {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, assignedStallId: stallId };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  function signOut() {
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, continueAsGuest, linkStallToUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
