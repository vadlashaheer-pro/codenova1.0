import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserPreferences, UserProfile } from '../types/ide';

const GUEST_PREFS_KEY = 'codenova_guest_prefs_v1';
const BOOTSTRAPPED_ADMIN_EMAIL = 'arham.aiacademy@gmail.com';

const DEFAULT_PREFS: UserPreferences = {
  theme: 'dark',
  editorTheme: 'codenova-dark',
  fontSize: 14,
  tabSize: 2,
  wordWrap: true,
  minimap: false,
  recentLanguages: ['python', 'javascript', 'cpp', 'web-playground'],
};

function loadGuestPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(GUEST_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences;
  authReady: boolean;
  isAdmin: boolean;
  isGuest: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  recordRecentLanguage: (languageId: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadGuestPrefs());
  const [authReady, setAuthReady] = useState(false);

  // Sync light/dark class on <html>
  useEffect(() => {
    const isDark = preferences.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [preferences.theme]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setPreferences(loadGuestPrefs());
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        const isBootstrappedAdmin =
          Boolean(user.emailVerified) &&
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        let hasAdminDoc = false;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          hasAdminDoc = adminSnap.exists();
        } catch {
          hasAdminDoc = false;
        }

        const resolvedRole: 'user' | 'admin' =
          isBootstrappedAdmin || hasAdminDoc ? 'admin' : 'user';

        if (snap.exists()) {
          const data = snap.data();
          const loadedPrefs: UserPreferences = {
            theme: data.theme === 'light' ? 'light' : 'dark',
            editorTheme: data.editorTheme || 'codenova-dark',
            fontSize: typeof data.fontSize === 'number' ? data.fontSize : 14,
            tabSize: typeof data.tabSize === 'number' ? data.tabSize : 2,
            wordWrap: Boolean(data.wordWrap),
            minimap: Boolean(data.minimap),
            recentLanguages: Array.isArray(data.recentLanguages)
              ? data.recentLanguages
              : DEFAULT_PREFS.recentLanguages,
          };
          setPreferences(loadedPrefs);
          setProfile({
            ...loadedPrefs,
            uid: user.uid,
            email: data.email || user.email || '',
            displayName: data.displayName || user.displayName || 'Developer',
            photoURL: data.photoURL || user.photoURL || '',
            role: resolvedRole === 'admin' || data.role === 'admin' ? 'admin' : 'user',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else {
          const guestPrefs = loadGuestPrefs();
          const displayName = (user.displayName || user.email?.split('@')[0] || 'Developer').slice(0, 100);
          const email = (user.email || 'user@codenova.dev').slice(0, 254);
          const photoURL = (user.photoURL || '').slice(0, 500);

          const newProfileDoc = {
            uid: user.uid,
            email,
            displayName,
            photoURL,
            role: resolvedRole,
            theme: guestPrefs.theme,
            editorTheme: guestPrefs.editorTheme,
            fontSize: guestPrefs.fontSize,
            tabSize: guestPrefs.tabSize,
            wordWrap: guestPrefs.wordWrap,
            minimap: guestPrefs.minimap,
            recentLanguages: guestPrefs.recentLanguages.slice(0, 15),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          await setDoc(userRef, newProfileDoc);
          setPreferences(guestPrefs);
          setProfile({
            ...guestPrefs,
            uid: user.uid,
            email,
            displayName,
            photoURL,
            role: resolvedRole,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error('Failed to load or initialize user profile:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next: UserPreferences = {
          ...prev,
          ...patch,
          recentLanguages: (patch.recentLanguages ?? prev.recentLanguages).slice(0, 15),
        };
        try {
          localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        const allowedPatch: Record<string, any> = { updatedAt: serverTimestamp() };
        if (patch.theme !== undefined) allowedPatch.theme = patch.theme;
        if (patch.editorTheme !== undefined) allowedPatch.editorTheme = patch.editorTheme;
        if (patch.fontSize !== undefined) allowedPatch.fontSize = Math.max(10, Math.min(28, patch.fontSize));
        if (patch.tabSize !== undefined) allowedPatch.tabSize = Math.max(2, Math.min(8, patch.tabSize));
        if (patch.wordWrap !== undefined) allowedPatch.wordWrap = Boolean(patch.wordWrap);
        if (patch.minimap !== undefined) allowedPatch.minimap = Boolean(patch.minimap);
        if (patch.recentLanguages !== undefined) {
          allowedPatch.recentLanguages = patch.recentLanguages.slice(0, 15);
        }
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), allowedPatch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [firebaseUser]
  );

  const recordRecentLanguage = useCallback(
    (languageId: string) => {
      setPreferences((prev) => {
        const deduped = [languageId, ...prev.recentLanguages.filter((id) => id !== languageId)].slice(0, 10);
        const next = { ...prev, recentLanguages: deduped };
        try {
          localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        if (firebaseUser) {
          updateDoc(doc(db, 'users', firebaseUser.uid), {
            recentLanguages: deduped,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        return next;
      });
    },
    [firebaseUser]
  );

  const isAdmin = profile?.role === 'admin';
  const isGuest = !firebaseUser;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        preferences,
        authReady,
        isAdmin,
        isGuest,
        signInWithGoogle,
        signOut,
        updatePreferences,
        recordRecentLanguage,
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
