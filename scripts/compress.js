// Writes .gz and .br copies next to built scripts and styles so the server can send them directly.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
for (const dir of ['dist/site', 'dist/admin']) for (const file of readdirSync(dir, { recursive: true })) {
  if (!/\.(js|css|svg)$/.test(file)) continue;
  const path = join(dir, file), source = readFileSync(path);
  writeFileSync(`${path}.gz`, gzipSync(source, { level: 9 })); writeFileSync(`${path}.br`, brotliCompressSync(source));
}
