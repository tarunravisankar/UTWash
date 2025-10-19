'use client';

import React, { useState, useEffect } from 'react';
import { initializeFirebase, FirebaseProvider } from '@/firebase';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Database } from 'firebase/database';

interface FirebaseInstances {
  app: FirebaseApp;
  auth: Auth;
  db: Database;
}

export function FirebaseClientProvider({ children }: { children: React.ReactNode }) {
  const [instances, setInstances] = useState<FirebaseInstances | null>(null);

  useEffect(() => {
    // This effect runs only on the client, ensuring Firebase is initialized once.
    if (!instances) {
      const { app, auth, db } = initializeFirebase();
      setInstances({ app, auth, db });
    }
  }, [instances]);

  if (!instances) {
    // You can render a loading state here if needed
    return null;
  }

  return (
    <FirebaseProvider app={instances.app} auth={instances.auth} db={instances.db}>
      {children}
    </FirebaseProvider>
  );
}
