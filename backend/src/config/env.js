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

export function getConfig() {
  return {
    port: Number(readEnv('PORT') || 4000),
    nodeEnv: readEnv('NODE_ENV') || 'development',
    corsOrigin: readEnv('CORS_ORIGIN') || 'http://localhost:5173',
    jwtSecret: readEnv('JWT_SECRET') || 'entrenhabitos-dev-secret-only-local-fallback',
    supabaseProjectRef: readEnv('SUPABASE_PROJECT_REF') || '',
    supabaseUrl: readEnv('SUPABASE_URL') || '',
    supabasePublishableKey: readEnv('SUPABASE_PUBLISHABLE_KEY') || '',
    databaseUrl: readEnv('DATABASE_URL') || '',
    netlifySiteUrl: readEnv('URL') || '',
    netlifyDeployPrimeUrl: readEnv('DEPLOY_PRIME_URL') || '',
    adminEmail: readEnv('ADMIN_EMAIL') || 'admin@entrenhabitos.app',
    adminPassword: readEnv('ADMIN_PASSWORD') || '',
    adminName: readEnv('ADMIN_NAME') || 'Administrador Entrenhabitos'
  };
}
