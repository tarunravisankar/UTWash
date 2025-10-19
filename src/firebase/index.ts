'use client';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';
import { firebaseConfig } from './config';

// Export hooks and providers
export { FirebaseProvider, useFirebase, useFirebaseApp, useAuth, useDatabase } from './provider';
export { useUser } from './auth/use-user';
export { FirebaseClientProvider } from './client-provider';

interface FirebaseInstances {
    app: FirebaseApp;
    auth: Auth;
    db: Database;
}

// Singleton to store Firebase instances
let firebaseInstances: FirebaseInstances | null = null;

export function initializeFirebase(): FirebaseInstances {
  if (typeof window === 'undefined') {
    // On the server, we don't initialize Firebase.
    // This will be handled by the client-provider.
    // We return a set of dummy objects to prevent errors during SSR.
    return {
        app: {} as FirebaseApp,
        auth: {} as Auth,
        db: {} as Database,
    };
  }

  if (firebaseInstances) {
    return firebaseInstances;
  }

  const apps = getApps();
  const app = apps.length ? apps[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getDatabase(app);

  firebaseInstances = { app, auth, db };
  return firebaseInstances;
}
