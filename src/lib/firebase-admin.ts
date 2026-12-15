import { initializeApp, getApps, getApp, cert, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

/**
 * Server-side Firebase Admin setup.
 *
 * The Admin SDK needs credentials that are never shipped to the browser. Provide
 * one of these on the server (never in the repo):
 *
 *   FIREBASE_SERVICE_ACCOUNT_JSON  the whole service-account JSON in one variable
 *                                  (handy on hosts with no file system secrets)
 *   GOOGLE_APPLICATION_CREDENTIALS path to a service-account JSON file
 *   Application Default Credentials
 *                                  automatic on Cloud Run / GCE / App Engine
 *
 * FIREBASE_PROJECT_ID overrides the project id from firebase-applet-config.json.
 */
const projectId = process.env['FIREBASE_PROJECT_ID']?.trim() || firebaseConfig.projectId;

function readServiceAccountFromEnv(): Record<string, unknown> | null {
  const raw = process.env['FIREBASE_SERVICE_ACCOUNT_JSON']?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    // Tolerate hosts that store the JSON base64-encoded.
    return parsed;
  } catch {
    try {
      return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')) as Record<string, unknown>;
    } catch {
      console.error(
        '[firebase-admin] FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON or base64-encoded JSON. ' +
          'Falling back to Application Default Credentials.',
      );
      return null;
    }
  }
}

function createAdminApp(): App {
  const serviceAccount = readServiceAccountFromEnv();
  if (serviceAccount) {
    return initializeApp({
      projectId,
      credential: cert(serviceAccount as Parameters<typeof cert>[0]),
    });
  }
  // ADC: GOOGLE_APPLICATION_CREDENTIALS, or the metadata server on Google Cloud.
  return initializeApp({ projectId });
}

const adminApp = getApps().length ? getApp() : createAdminApp();

export const adminAuth = getAuth(adminApp);
