import { resolve, dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  if (production && !env.DATA_DIR) throw new Error('Set DATA_DIR to a persistent folder outside the code checkout. It holds the database and uploaded images.');
  if (production && !env.PUBLIC_URL) throw new Error('Set PUBLIC_URL to the full website address, for example https://www.example.com');
  const dataDir = env.DATA_DIR ? (isAbsolute(env.DATA_DIR) ? env.DATA_DIR : resolve(root, env.DATA_DIR)) : join(root, '.data');
  return {
    production, dataDir,
    port: env.PORT || 4000,
    host: env.HOST || (production ? '0.0.0.0' : '127.0.0.1'),
    publicUrl: (env.PUBLIC_URL || `http://localhost:${env.PORT || 4000}`).replace(/\/+$/, ''),
    // Number of reverse proxies in front of the app. Needed for correct visitor IP addresses in rate limits.
    trustProxy: Number(env.TRUST_PROXY || 0) || false,
    setupToken: env.SETUP_TOKEN || '',
    mediaQuotaBytes: Number(env.MEDIA_QUOTA_MB || 5120) * 1024 * 1024
  };
}
