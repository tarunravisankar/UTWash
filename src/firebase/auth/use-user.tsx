'use client';

import { useState, useEffect } from 'react';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';
import { useFirebaseApp } from '@/firebase/provider';
import type { FirebaseApp } from 'firebase/app';

interface UseUserReturn {
  user: User | null;
  isLoading: boolean;
  app: FirebaseApp | null;
}

export const useUser = (): UseUserReturn => {
  const app = useFirebaseApp();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!app) {
        // This can happen during server-side rendering or before the app is initialized.
        setIsLoading(false);
        return;
    }
    const auth = getAuth(app);
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [app]);

  return { user, isLoading, app };
};
