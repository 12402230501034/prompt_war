import * as admin from 'firebase-admin';

/**
 * Initialize Firebase Admin SDK using a Base64-encoded service account.
 * This avoids multiline JSON in environment variables (which breaks in
 * many CI/CD and container environments).
 */
function initializeFirebase(): admin.app.App {
  const base64ServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  const databaseURL = process.env.FIREBASE_DATABASE_URL;

  if (!databaseURL) {
    console.error('[FIREBASE] Missing FIREBASE_DATABASE_URL');
    throw new Error('FIREBASE_DATABASE_URL environment variable is required');
  }

  try {
    if (base64ServiceAccount) {
      console.log('[FIREBASE] Attempting initialization with service account...');
      const serviceAccount = JSON.parse(
        Buffer.from(base64ServiceAccount, 'base64').toString('utf-8')
      );
      return admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL,
      });
    }

    console.log('[FIREBASE] Attempting initialization with application default credentials...');
    return admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      databaseURL,
    });
  } catch (err) {
    console.error('[FIREBASE] admin.initializeApp failed:', err);
    throw err;
  }
}

let app: admin.app.App;

try {
  app = initializeFirebase();
} catch (error) {
  console.error('[FIREBASE] Critical initialization error:', error);
  try {
    app = admin.app();
  } catch (secondError) {
    console.error('[FIREBASE] Could not recover even with admin.app():', secondError);
    throw error;
  }
}

/** Firebase Realtime Database instance */
export const db = admin.database();

/** Firebase Auth instance for verifying tokens */
export const auth = admin.auth();

export default app;
