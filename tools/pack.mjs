// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Builds dist/star-citizen-<version>.libreshard, the file users install in LibreShard (a zip with
// manifest.json at the top): the connector's files, its licences and the notice. Checks first that
// the manifest is up to date. Run "npm run pack".

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { buildManifest } from './build-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = buildManifest();
const onDisk = fs.readFileSync(path.join(root, 'connector', 'manifest.json'), 'utf8');
if (onDisk !== JSON.stringify(manifest, null, 2) + '\n') {
  console.error('connector/manifest.json is out of date: run "npm run manifest" first');
  process.exit(1);
}

// [path in the zip, file]
const files = [
  ...fs.readdirSync(path.join(root, 'connector')).filter((f) => /\.(mjs|json)$/.test(f)).sort().map((f) => [f, path.join('connector', f)]),
  ...fs.readdirSync(path.join(root, 'LICENSES')).sort().map((f) => [`LICENSES/${f}`, path.join('LICENSES', f)]),
  ['NOTICE', 'NOTICE'],
  ['README.md', 'README.md'],
];

// A zip with deflated entries, at a fixed date so the same files give the same bytes
function zip(entries) {
  const DOS_TIME = 0; // 00:00:00
  const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // made by
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(deflated.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, deflated);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + deflated.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

const entries = files.map(([name, file]) => [name, fs.readFileSync(path.join(root, file))]);
const out = path.join(root, 'dist', `${manifest.id}-${manifest.version}.libreshard`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zip(entries));
console.log(`Wrote ${path.relative(root, out)}: ${entries.length} files, ${fs.statSync(out).size} bytes`);
for (const [name, data] of entries) console.log(`  ${name} (${data.length})`);
