// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Checks the packed .libreshard the way LibreShard does before installing it (its installer.js:
// extract, validate the manifest, sizes), with a checkout of the app that has its npm dependencies.
//
//   node tools/check-with-app.mjs <libreshard checkout> [--any-version]
//
// --any-version skips "minAppVersion", for a checkout of main that still has the last release's
// version.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildManifest } from './build-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!app || !fs.existsSync(path.join(app, 'installer.js'))) {
  console.error('Usage: node tools/check-with-app.mjs <libreshard checkout> [--any-version]');
  process.exit(1);
}
const require = createRequire(path.join(path.resolve(app), 'package.json'));
const installer = require('./installer.js');
const appVersion = require('./package.json').version;

const manifest = buildManifest();
const file = path.join(root, 'dist', `${manifest.id}-${manifest.version}.libreshard`);
if (!fs.existsSync(file)) { console.error(`No ${path.relative(root, file)}: run "npm run pack" first`); process.exit(1); }

const checkVersion = !process.argv.includes('--any-version');
const r = await installer.prepare(file, checkVersion ? { appVersion } : {});
r.cleanup();
if (!r.ok) {
  console.error(`LibreShard ${appVersion} would refuse it:\n  ${r.errors.join('\n  ')}`);
  process.exit(1);
}
if (r.kind !== 'connector') { console.error(`LibreShard sees a ${r.kind}, not a connector`); process.exit(1); }
console.log(`LibreShard ${appVersion} accepts ${path.basename(file)}: ${r.manifest.actions.length} actions, ${r.manifest.state.length} state keys, ${r.size.files} files, ${r.size.bytes} bytes (${r.size.jsBytes} of JavaScript)`);
