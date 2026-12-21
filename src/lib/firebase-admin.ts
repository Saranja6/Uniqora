import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function loadFirebaseProjectId(): string | undefined {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID;
  }

  const candidates = [
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];

  for (const configPath of candidates) {
    try {
      if (!fs.existsSync(configPath)) continue;
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
        projectId?: string;
      };
      if (parsed.projectId) return parsed.projectId;
    } catch {
      // Try next candidate
    }
  }

  return 'auspicious-xyston-rc43l';
}

function createAdminApp() {
  if (getApps().length > 0) return getApp();

  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawServiceAccount) {
    try {
      const parsed = JSON.parse(rawServiceAccount);
      return initializeApp({
        credential: cert(parsed),
        projectId: parsed.project_id ?? loadFirebaseProjectId(),
      });
    } catch (err) {
      console.error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
    }
  }

  const projectId = loadFirebaseProjectId();
  return initializeApp(projectId ? { projectId } : {});
}

const adminApp = createAdminApp();
export const adminAuth = getAuth(adminApp);
