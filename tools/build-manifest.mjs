// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Writes connector/manifest.json from package.json's version and the tables in state.mjs and
// actions.mjs, so the manifest never disagrees with the code. Run "npm run manifest".

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATE, GROUPS } from '../connector/state.mjs';
import { ACTIONS, GROUP_LABELS } from '../connector/actions.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

// Shown before installing: what it does, that it's unofficial, how it uses data and a contact (the
// Star Citizen Developer Terms ask for all of it). Up to 300 characters.
export const DESCRIPTION = 'Unofficial: not endorsed or supported by RSI or Cloud Imperium Games. Shows your ship\'s state from Star Citizen\'s Game Telemetry on your shards and runs game actions when you press their buttons. Data stays on your PC and tablets. Help and privacy: libreshard@gmail.com';

export function buildManifest() {
  return {
    id: 'star-citizen',
    type: 'connector',
    name: 'Star Citizen',
    version: pkg.version,
    author: 'LibreShard',
    license: pkg.license,
    url: 'https://github.com/libreshard/sc-connector',
    description: DESCRIPTION,
    main: 'connector.mjs',
    minAppVersion: '0.8.2',
    settings: [
      { id: 'passphrase', type: 'secret', label: { en: 'Telemetry passphrase (Game Telemetry Passphrase)', es: 'Frase de telemetría (Game Telemetry Passphrase)', fr: 'Phrase de télémétrie (Game Telemetry Passphrase)', pt: 'Frase de telemetria (Game Telemetry Passphrase)' } },
      { id: 'port', type: 'number', label: { en: 'Port', es: 'Puerto', fr: 'Port', pt: 'Porta' }, default: 2942, min: 1024, max: 65535 },
      // Off by default: the README's "Your data" says what each one shares
      ...Object.entries(GROUPS).map(([id, label]) => ({ id, type: 'toggle', label, default: false })),
    ],
    connect: ['grpc://127.0.0.1:{port}'],
    state: STATE.map(({ id, type, label }) => ({ id, type, label })),
    actions: ACTIONS.map(({ id, group, label }) => ({ id, label, group: GROUP_LABELS[group] })),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(root, 'connector', 'manifest.json');
  fs.writeFileSync(file, JSON.stringify(buildManifest(), null, 2) + '\n');
  console.log(`Wrote ${path.relative(root, file)}`);
}
