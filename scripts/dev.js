// Rebuilds the website and CMS on change and restarts the server: npm run dev
import { spawn, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
const node = process.execPath, vite = 'node_modules/vite/bin/vite.js', configs = ['site', 'ssr', 'admin'];
rmSync('dist', { recursive: true, force: true });
for (const name of configs) { const result = spawnSync(node, [vite, 'build', '--logLevel', 'warn', '--config', `vite.${name}.config.js`], { stdio: 'inherit' }); if (result.status) process.exit(1); }
const children = [
  ...configs.map(name => spawn(node, [vite, 'build', '--watch', '--logLevel', 'warn', '--config', `vite.${name}.config.js`], { stdio: 'inherit' })),
  spawn(node, ['--env-file-if-exists=.env', '--watch-path=server/src', '--watch-path=shared', 'server/src/index.js'], { stdio: 'inherit' })
];
const stop = () => { children.forEach(child => child.kill()); process.exit(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
