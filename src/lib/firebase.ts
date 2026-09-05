import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// If a custom firestoreDatabaseId is provided in config, pass it
const databaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;

// Force long-polling to prevent WebSocket connection drops in sandboxed/restricted environments
export const db: Firestore = initializeFirestore(app, {
  experimentalForceLongPolling: true
}, databaseId);

export { app };
