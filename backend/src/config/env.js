import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

function resolveLocalEnvPath() {
  if (import.meta?.url) {
    const filename = fileURLToPath(import.meta.url);
    return path.resolve(path.dirname(filename), '../../.env');
  }
  if (typeof __dirname === 'string') {
    return path.resolve(__dirname, '../../.env');
  }
  return path.resolve(process.cwd(), '.env');
}

const isNetlifyRuntime = Boolean(
  process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || globalThis.Netlify
);

if (!isNetlifyRuntime) {
  const envPath = resolveLocalEnvPath();
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, quiet: true });
  }
}

function readEnv(key) {
  try {
    const netlifyVal = globalThis.Netlify?.env?.get?.(key);
    if (netlifyVal !== undefined && netlifyVal !== '') {
      return netlifyVal;
    }
  } catch {
    // Fuera de contexto de request en Netlify Functions, usar process.env
  }
  return process.env[key] ?? '';
}

export const DEV_JWT_FALLBACK = 'entrenhabitos-dev-secret-only-local-fallback';

/**
 * Valida en modo fail-closed que produccion cuente con un JWT_SECRET robusto.
 */
export function assertSafeJwtSecret(rawSecret, nodeEnv = 'development') {
  const clean = String(rawSecret || '').trim();
  if (nodeEnv === 'production') {
    if (!clean || clean === DEV_JWT_FALLBACK || clean.length < 32) {
      throw new Error(
        'SECURITY_CONFIG_ERROR: JWT_SECRET invalido o inseguro en produccion (minimo 32 caracteres y distinto del valor de desarrollo)'
      );
    }
    return clean;
  }
  return clean || DEV_JWT_FALLBACK;
}

export function getConfig() {
  const nodeEnv = readEnv('NODE_ENV') || 'development';
  const jwtSecret = assertSafeJwtSecret(readEnv('JWT_SECRET'), nodeEnv);
  const demoFlag = String(readEnv('ENABLE_DEMO_MODE') || '').trim().toLowerCase();

  return {
    port: Number(readEnv('PORT') || 4000),
    nodeEnv,
    corsOrigin: readEnv('CORS_ORIGIN') || 'http://localhost:5173',
    jwtSecret,
    enableDemoMode: demoFlag !== 'false',
    supabaseProjectRef: readEnv('SUPABASE_PROJECT_REF') || '',
    supabaseUrl: readEnv('SUPABASE_URL') || '',
    supabasePublishableKey: readEnv('SUPABASE_PUBLISHABLE_KEY') || '',
    databaseUrl: readEnv('DATABASE_URL') || '',
    netlifySiteUrl: readEnv('URL') || '',
    netlifyDeployPrimeUrl: readEnv('DEPLOY_PRIME_URL') || '',
    adminEmail: readEnv('ADMIN_EMAIL') || 'admin@entrenhabitos.app',
    adminPassword: readEnv('ADMIN_PASSWORD') || '',
    adminName: readEnv('ADMIN_NAME') || 'Administrador Entrenhabitos',
    publicAppUrl: readEnv('PUBLIC_APP_URL') || readEnv('URL') || 'https://entrenhabitos-app.netlify.app',
    emailProvider: (readEnv('EMAIL_PROVIDER') || 'disabled').toLowerCase(),
    resendApiKey: readEnv('RESEND_API_KEY') || '',
    emailFrom: readEnv('EMAIL_FROM') || 'Entrenhabitos <no-reply@entrenhabitos.app>',
    vapidPublicKey: readEnv('VAPID_PUBLIC_KEY') || '',
    vapidPrivateKey: readEnv('VAPID_PRIVATE_KEY') || '',
    vapidSubject: readEnv('VAPID_SUBJECT') || 'mailto:soporte@entrenhabitos.app'
  };
}
