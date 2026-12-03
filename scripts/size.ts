import { readFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const files = ['dist/index.js', 'dist/index.cjs'];
const format = (bytes: number): string => `${(bytes / 1024).toFixed(2)} kB`;

console.log('file'.padEnd(20), 'raw'.padStart(10), 'gzip'.padStart(10), 'brotli'.padStart(10));

for (const file of files) {
  const contents = readFileSync(file);
  console.log(
    file.padEnd(20),
    format(contents.length).padStart(10),
    format(gzipSync(contents, { level: 9 }).length).padStart(10),
    format(brotliCompressSync(contents).length).padStart(10),
  );
}
