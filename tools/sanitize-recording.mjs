// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Turns a recording of TelemetryStream frames (one JSON frame per line, as @grpc/proto-loader gives
// them, with a "t" in ms) into a test fixture: proto field names, a few frames (each one where
// something besides the instruments changed, plus one every --every frames), times made relative,
// and nothing personal. Removed: the player's name, money, location, seat and crime stat, the
// quantum destination, the shard, the graphics card's memory, the weapons' entity ids and the real
// date. A tracked contract keeps its numbers but not its texts.
//
//   node tools/sanitize-recording.mjs <recording.ndjson> <fixture.ndjson> [--every 100]

import fs from 'node:fs';
import schema from '../connector/schema.mjs';
import { toState } from '../connector/state.mjs';

const [input, output] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const everyAt = process.argv.indexOf('--every');
const every = everyAt > 0 ? Number(process.argv[everyAt + 1]) : 100;
if (!input || !output) {
  console.error('Usage: node tools/sanitize-recording.mjs <recording.ndjson> <fixture.ndjson> [--every 100]');
  process.exit(1);
}

// proto-loader's camelCase names back to the proto's
const camel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const NAMES = new Map();
for (const fields of Object.values(schema.messages)) for (const [name] of Object.values(fields)) NAMES.set(camel(name), name);

function protoNames(v) {
  if (Array.isArray(v)) return v.map(protoNames);
  if (!v || typeof v !== 'object') return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    if (k.startsWith('_')) continue; // proto-loader's oneof for an optional field
    out[NAMES.get(k) || k] = protoNames(x);
  }
  return out;
}

const EPOCH = Date.UTC(2026, 0, 1); // instead of the real date

function sanitize(frame, start) {
  const f = protoNames(frame);
  const st = f.actor && f.actor.state;
  if (st) {
    for (const k of ['player_name', 'uec_balance', 'seat_name', 'crime_stat']) delete st[k];
    if (st.location) st.location = st.location.armistice_zone ? { armistice_zone: true } : {};
    const c = st.tracked_contract && st.tracked_contract.details;
    if (c) {
      for (const [k, v] of [['contract_id', 'contract'], ['title', 'Contract'], ['giver_name', 'Giver']]) if (c[k]) c[k] = v;
      if (c.current_objective) c.current_objective = { text: 'Objective' };
      if (c.ends_at_unix_ms) c.ends_at_unix_ms = EPOCH + (Number(c.ends_at_unix_ms) - start);
    }
  }
  const d = f.game && f.game.debug;
  if (d) {
    if (d.shard_id) d.shard_id = 'shard';
    if (d.shard_name) d.shard_name = 'Shard';
    // The video memory says which graphics card the PC has
    if (d.vram) d.vram = { used_mb: 4000, budget_mb: 8000 };
    if (d.universe_time_unix_ms) d.universe_time_unix_ms = EPOCH + (Number(d.universe_time_unix_ms) - start);
  }
  const q = f.vehicle && f.vehicle.state && f.vehicle.state.quantum_travel;
  if (q && q.destination) q.destination = { id: 'destination', display_name: 'Destination' };
  // A weapon's name ends in its entity id, unique to the player's item
  if (f.weapons && f.weapons.weapons) f.weapons.weapons.forEach((w, i) => { if (w.name) w.name = w.name.replace(/_\d{6,}$/, `_${i + 1}`); });
  if (f.header && f.header.game_time_unix_ms) f.header.game_time_unix_ms = EPOCH + (f.header.game_time_unix_ms - start);
  return f;
}

const INSTRUMENTS = /^(flight\.(speed|altitude|radar-altitude|vertical-speed|heading|g|g-max|atmosphere|boost|boost-output)$|fuel\.|player\.(health|oxygen|hunger|thirst|body-temp|heart-rate|gravity|pressure)$|env\.(temperature|radiation)$|ship\.health|shields\.|quantum\.(spool|calibration|eta|distance))/;
const lines = fs.readFileSync(input, 'utf8').split('\n').filter((l) => l.trim());
const first = JSON.parse(lines[0]);
const start = (first.header && Number(first.header.gameTimeUnixMs)) || 0;
const t0 = first.t;
let last = null;
const out = [];
lines.forEach((line, i) => {
  const { t, ...frame } = JSON.parse(line);
  const f = sanitize(frame, start);
  const s = toState(f);
  const key = JSON.stringify(Object.entries(s).filter(([k]) => !INSTRUMENTS.test(k)));
  if (key !== last || i % every === 0 || f.events) {
    last = key;
    out.push(JSON.stringify({ t: t - t0, frame: f }));
  }
});
fs.writeFileSync(output, out.join('\n') + '\n');
console.log(`${out.length} of ${lines.length} frames written to ${output}`);
