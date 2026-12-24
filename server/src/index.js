import { createApp } from './app.js';
import { loadConfig } from './config.js';

try {
  const config = loadConfig();
  const app = await createApp({ logger: { level: process.env.LOG_LEVEL || (config.production ? 'info' : 'warn') } });
  // Some hosts pass a socket path in PORT instead of a number.
  await app.listen(Number.isNaN(Number(config.port)) ? { path: config.port } : { port: Number(config.port), host: config.host });
  console.log(`Website ${config.publicUrl}\nCMS     ${config.publicUrl}/admin`);
  if (config.production && !config.setupToken && !app.db.prepare('SELECT 1 FROM users LIMIT 1').get()) console.log('No CMS account exists. Set SETUP_TOKEN and open /admin, or run: npm run admin:create');
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => app.close().then(() => process.exit(0)));
} catch (error) { console.error(error.message); process.exit(1); }
