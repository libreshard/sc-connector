// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// The manifest is generated (npm run manifest): it must match the tables, and keep within what
// LibreShard accepts (connectors/manifest.js in LibreShard).

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildManifest } from '../tools/build-manifest.mjs';
import { ACTIONS } from '../connector/actions.mjs';

const onDisk = JSON.parse(fs.readFileSync(new URL('../connector/manifest.json', import.meta.url), 'utf8'));
const LANGS = ['en', 'es', 'fr', 'pt'];
const KEY = /^[a-z0-9_.-]{1,64}$/;

test('connector/manifest.json is up to date (run "npm run manifest")', () => {
  assert.deepEqual(onDisk, buildManifest());
});

test('within LibreShard\'s limits', () => {
  const m = onDisk;
  assert.match(m.id, /^[a-z0-9-]{1,64}$/);
  assert.equal(m.type, 'connector');
  assert.ok(m.description.length <= 300, `description has ${m.description.length} characters`);
  assert.match(m.license, /^(?=.*[A-Za-z0-9])[A-Za-z0-9.+\-() ]{1,64}$/);
  assert.match(m.main, /^[a-z0-9_-]+(\/[a-z0-9_-]+)*\.m?js$/i);
  assert.ok(fs.existsSync(new URL(`../connector/${m.main}`, import.meta.url)));
  assert.ok(m.actions.length <= 100 && m.state.length <= 250); // 250 state values since LibreShard 0.8.2
  for (const list of [m.actions, m.state]) {
    const ids = list.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, 'repeated ids');
    for (const x of list) {
      assert.match(x.id, KEY);
      for (const label of [x.label, x.group].filter(Boolean)) {
        assert.deepEqual(Object.keys(label).sort(), [...LANGS].sort(), x.id);
        for (const text of Object.values(label)) assert.ok(text.trim() && text.length <= 60, `${x.id}: ${text}`);
      }
    }
  }
  for (const s of m.state) assert.ok(['boolean', 'number', 'string', 'list'].includes(s.type), s.id);
});

test('no action the connector must never run', () => {
  const games = ACTIONS.map((a) => a.game);
  for (const banned of ['v_self_destruct', 'v_eject', 'v_emergency_exit']) assert.ok(!games.includes(banned), banned);
  assert.ok(!games.some((g) => g.startsWith('emote_') || g.startsWith('foip_')));
});

test('French labels use non-breaking spaces before : ; ? !', () => {
  for (const x of [...onDisk.actions, ...onDisk.state]) {
    for (const label of [x.label, x.group].filter(Boolean)) assert.doesNotMatch(label.fr, / [:;?!]/, x.id);
  }
});
