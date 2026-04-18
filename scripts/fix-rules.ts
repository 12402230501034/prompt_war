import * as admin from 'firebase-admin';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const base64SA = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
const dbURL = process.env.FIREBASE_DATABASE_URL;

if (!base64SA || !dbURL) {
  console.error('Missing env vars');
  process.exit(1);
}

const serviceAccount = JSON.parse(Buffer.from(base64SA, 'base64').toString('utf-8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: dbURL,
});

const db = admin.database();

async function setRules() {
  console.log('Setting Firebase RTDB rules...');
  const rules = {
    rules: {
      ".read": true,
      ".write": true
    }
  };
  await db.setRules(JSON.stringify(rules));
  console.log('✅ Rules set to public for debugging!');
  process.exit(0);
}

setRules().catch(console.error);
