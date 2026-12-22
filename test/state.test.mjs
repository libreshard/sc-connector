// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0

import test from 'node:test';
import assert from 'node:assert/strict';
import { STATE, toState } from '../connector/state.mjs';
import { loadFrames } from '../tools/fake-game.mjs';

const TYPES = { boolean: 'boolean', number: 'number', string: 'string' };
const frames = loadFrames();

test('every frame gives every declared key, of its type or null, and nothing else', () => {
  for (const frame of [...frames, {}, { game: { state: 'GAME_STATE_FRONT_END' } }]) {
    const s = toState(frame);
    assert.deepEqual(Object.keys(s).sort(), STATE.map((x) => x.id).sort());
    for (const { id, type } of STATE) {
      if (s[id] !== null) assert.equal(typeof s[id], TYPES[type], `${id} = ${JSON.stringify(s[id])}`);
      if (type === 'number' && s[id] !== null) assert.ok(Number.isFinite(s[id]), id);
    }
  }
});

test('on foot: no ship', () => {
  const s = toState(frames[0]);
  assert.equal(s['game.state'], 'in-game');
  assert.equal(s['player.locomotion'], 'on-foot');
  assert.equal(s['player.seated'], false);
  assert.equal(s['ship.present'], false);
  assert.equal(s['ship.name'], null);
  assert.equal(s['power.ship'], null);
  assert.equal(s['flight.coupled'], null);
});

test('seated in a ship: its state', () => {
  const s = toState(frames.find((f) => f.vehicle));
  assert.equal(s['player.seated'], true);
  assert.equal(s['player.role'], 'pilot');
  assert.equal(s['ship.present'], true);
  assert.equal(s['ship.name'], 'RSI Constellation Mk V Centaurus');
  assert.equal(s['ship.manufacturer'], 'Roberts Space Industries');
  assert.equal(s['ship.type'], 'spaceship');
  assert.equal(s['ship.mode'], 'scm');
  assert.equal(typeof s['ship.gear-down'], 'boolean');
  assert.equal(s['quantum.state'], 'off');
  assert.equal(s['ship.lights'], false);
  assert.ok(frames.some((f) => toState(f)['fuel.quantum'] === 100));
});

const ship = (state) => ({ game: { state: 'GAME_STATE_IN_GAME' }, vehicle: { state } });

test('shields: one, two or four faces', () => {
  const one = toState(ship({ shields: { level: 0.5, faces: [0.5] } }));
  assert.deepEqual(['front', 'back', 'left', 'right'].map((x) => one[`shields.${x}`]), [50, 50, 50, 50]);
  const two = toState(ship({ shields: { level: 0.5, faces: [0.25, 0.75] } }));
  assert.deepEqual(['front', 'back', 'left', 'right'].map((x) => two[`shields.${x}`]), [25, 75, null, null]);
  const four = toState(ship({ shields: { faces: [1, 0.5, 0, 2] } }));
  assert.deepEqual(['front', 'back', 'left', 'right'].map((x) => four[`shields.${x}`]), [100, 50, 0, 100]);
  assert.equal(four['shields.level'], 0); // not sent: 0
  assert.equal(toState(ship({}))['shields.front'], null); // no shields
});

test('warnings: each light, and whether any is minor or major', () => {
  const calm = toState(ship({ annunciators: { pwr: 'ANNUNCIATOR_STATE_NOMINAL', wpn: 'ANNUNCIATOR_STATE_OFF' } }));
  assert.equal(calm['warn.pwr'], 'nominal');
  assert.equal(calm['warn.wpn'], 'off');
  assert.equal(calm['warn.thr'], null);
  assert.equal(calm['warn.caution'], false);
  assert.equal(calm['warn.master'], false);
  const minor = toState(ship({ annunciators: { cool: 'ANNUNCIATOR_STATE_MINOR_FLASHING' } }));
  assert.equal(minor['warn.cool'], 'minor-flashing');
  assert.deepEqual([minor['warn.caution'], minor['warn.master']], [true, false]);
  const major = toState(ship({ annunciators: { misl: 'ANNUNCIATOR_STATE_MAJOR_ON' } }));
  assert.equal(major['warn.misl'], 'major');
  assert.deepEqual([major['warn.caution'], major['warn.master']], [true, true]);
});

test('quantum travel and instruments', () => {
  const s = toState(ship({
    quantum_travel: { state: 'QUANTUM_TRAVEL_STATE_TRAVELING', spool_ratio: 1, calibration_ratio: 0.333, destination: { id: 'x', display_name: 'Somewhere' }, eta_seconds: 12.6, remaining_distance_m: 1234567 },
    flight: { instruments: { speed: 123.4, heading: 359.7, g_meter: { current: 1.26 }, boost: { reserves: 0.5, engaged: true }, hydrogen_fuel: 0.876, vertical_speed_indicator: -3.21 } },
  }));
  assert.equal(s['quantum.state'], 'traveling');
  assert.equal(s['quantum.spool'], 100);
  assert.equal(s['quantum.calibration'], 33);
  assert.equal(s['quantum.destination'], 'Somewhere');
  assert.equal(s['quantum.eta'], 13);
  assert.equal(s['quantum.distance'], 1234.6);
  assert.equal(s['flight.speed'], 123);
  assert.equal(s['flight.heading'], 0);
  assert.equal(s['flight.g'], 1.3);
  assert.equal(s['flight.boost'], 50);
  assert.equal(s['flight.boosting'], true);
  assert.equal(s['fuel.hydrogen'], 88);
  assert.equal(s['fuel.quantum'], null); // no quantum fuel tank
  assert.equal(s['flight.altitude'], null); // only near a planet
  assert.equal(s['flight.vertical-speed'], -3.2);
});

test('a value from a newer game is null, not a crash', () => {
  const s = toState({ game: { state: 77 }, actor: { state: { locomotion: 9, operator_mode: 99 } }, vehicle: { state: { type: 12, master_mode: { mode: 8 }, flight: { state: { gear: 9 } } } } });
  assert.equal(s['game.state'], null);
  assert.equal(s['player.locomotion'], null);
  assert.equal(s['player.mode'], null);
  assert.equal(s['ship.type'], null);
  assert.equal(s['ship.mode'], null);
  assert.equal(s['ship.gear'], null);
  assert.equal(s['ship.gear-down'], null);
});

test('nothing personal gets through', () => {
  const frame = structuredClone(frames.find((f) => f.vehicle));
  Object.assign(frame.actor.state, {
    player_name: 'SecretPilot', uec_balance: 987654321, seat_name: 'SecretSeat', crime_stat: 3,
    location: { hierarchy: [{ id: 'a', display_name: 'SecretPlace' }], jurisdiction: { id: 'j', display_name: 'SecretLaw' } },
    tracked_contract: { details: { title: 'SecretContract' } },
  });
  frame.game.debug = { shard_id: 'SecretShard', shard_name: 'SecretShardName' };
  const out = JSON.stringify(toState(frame));
  for (const secret of ['Secret', '987654321']) assert.ok(!out.includes(secret), secret);
});
