import firebaseConfig from '../../firebase-client-config.json' with { type: 'json' };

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
 * FIREBASE_PROJECT_ID overrides the project id from firebase-client-config.json.
 *
 * The SDK is imported on first use rather than at module load: on a serverless
 * host the entry point is evaluated for every cold start, and pulling in the
 * Admin SDK there costs start-up time and can fail on hosts whose runtime
 * cannot load one of its dependencies. Public routes never need it.
 */
const projectId = process.env['FIREBASE_PROJECT_ID']?.trim() || firebaseConfig.projectId;

type AdminAuth = import('firebase-admin/auth').Auth;

let cachedAuth: AdminAuth | null = null;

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

/** Returns the Admin Auth client, initialising the SDK the first time it is needed. */
export async function getAdminAuth(): Promise<AdminAuth> {
  if (cachedAuth) return cachedAuth;

  const { initializeApp, getApps, getApp, cert } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');

  const serviceAccount = readServiceAccountFromEnv();
  const adminApp = getApps().length
    ? getApp()
    : initializeApp(
        serviceAccount
          ? { projectId, credential: cert(serviceAccount as Parameters<typeof cert>[0]) }
          : // ADC: GOOGLE_APPLICATION_CREDENTIALS, or the metadata server on Google Cloud.
            { projectId },
      );

  cachedAuth = getAuth(adminApp);
  return cachedAuth;
}
