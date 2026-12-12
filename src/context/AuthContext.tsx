import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';

export const ADMIN_EMAIL = 'shreyashivpeth@gmail.com';

function getAllowedAdminEmails(): string[] {
  const configured = (import.meta.env.VITE_ADMIN_EMAILS as string | undefined) || '';
  const list = configured
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!list.includes(ADMIN_EMAIL.toLowerCase())) {
    list.push(ADMIN_EMAIL.toLowerCase());
  }
  return list;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phone?: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt?: string;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  error: string | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAllowlistedAdminDoc, setIsAllowlistedAdminDoc] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowedEmails = getAllowedAdminEmails();
  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (isAllowlistedAdminDoc ||
        (user.email && allowedEmails.includes(user.email.toLowerCase())))
  );

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;
    let isMounted = true;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (!isMounted) return;
      setUser(currentUser);

      if (currentUser) {
        // Check /admins/{uid} allowlist document (read-only by owner per firestore.rules)
        if (currentUser.emailVerified) {
          try {
            const adminDocSnap = await getDoc(doc(db, 'admins', currentUser.uid));
            if (isMounted) {
              setIsAllowlistedAdminDoc(adminDocSnap.exists());
            }
          } catch {
            if (isMounted) {
              setIsAllowlistedAdminDoc(false);
            }
          }
        } else {
          setIsAllowlistedAdminDoc(false);
        }

        const userDocRef = doc(db, 'users', currentUser.uid);

        // Fetch or create initial profile (always role: 'user' on client create; privilege escalation blocked in rules)
        try {
          const snapshot = await getDoc(userDocRef);
          if (!snapshot.exists() && currentUser.emailVerified) {
            const newProfile: UserProfile = {
              id: currentUser.uid,
              email: currentUser.email || '',
              displayName: currentUser.displayName || 'Client',
              photoURL: currentUser.photoURL || '',
              role: 'user',
              createdAt: new Date().toISOString(),
            };
            await setDoc(userDocRef, newProfile);
            if (isMounted) setUserProfile(newProfile);
          } else if (snapshot.exists()) {
            if (isMounted) setUserProfile(snapshot.data() as UserProfile);
          }
        } catch (err) {
          console.error('Error fetching/creating user document:', err);
        }

        // Setup real-time listener for profile updates
        unsubscribeProfile = onSnapshot(
          userDocRef,
          (docSnap) => {
            if (isMounted && docSnap.exists()) {
              setUserProfile(docSnap.data() as UserProfile);
            }
          },
          (snapshotError) => {
            try {
              handleFirestoreError(snapshotError, OperationType.GET, `users/${currentUser.uid}`);
            } catch {
              // error logged
            }
          }
        );
      } else {
        setUserProfile(null);
        setIsAllowlistedAdminDoc(false);
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }
      }

      if (isMounted) {
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);

  const signInWithGoogle = async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      console.error('Google Sign-in failed:', err);
      if (firebaseErr.code !== 'auth/popup-closed-by-user') {
        setError(firebaseErr.message || 'Failed to authenticate with Google. Please try again.');
      }
      throw err;
    }
  };

  const signOut = async () => {
    setError(null);
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setUserProfile(null);
      setIsAllowlistedAdminDoc(false);
    } catch (err: unknown) {
      const firebaseErr = err as { message?: string };
      console.error('Sign-out failed:', err);
      setError(firebaseErr.message || 'Failed to sign out.');
      throw err;
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        error,
        isAdmin,
        signInWithGoogle,
        signOut,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
