// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0

import test from 'node:test';
import assert from 'node:assert/strict';
import { STATE, GROUPS, createState, toState } from '../connector/state.mjs';
import { loadFrames } from '../tools/fake-game.mjs';

const frames = loadFrames();
const ofType = (type, v) => (type === 'list' ? Array.isArray(v) && v.every((x) => typeof x === 'string') : typeof v === type && (type !== 'number' || Number.isFinite(v)));
const ALL = { personal: true, perf: true };

test('every frame gives every declared key, of its type or null, and nothing else', () => {
  for (const share of [undefined, ALL]) {
    const convert = createState(share);
    for (const frame of [...frames, {}, { game: { state: 'GAME_STATE_FRONT_END' } }]) {
      const s = convert(frame);
      assert.deepEqual(Object.keys(s).sort(), STATE.map((x) => x.id).sort());
      for (const { id, type } of STATE) if (s[id] !== null) assert.ok(ofType(type, s[id]), `${id} = ${JSON.stringify(s[id])}`);
    }
  }
});

test('the recording fills the new keys', () => {
  const s = toState(frames.find((f) => f.vehicle && f.weapons), ALL);
  assert.equal(s['game.mode'], 'SC_Default');
  assert.equal(s['ship.class'], 'RSI_Constellation_Mk5_Centaurus');
  assert.equal(s['player.oxygen'], 100);
  assert.equal(s['player.body-temp'], 36.5);
  assert.equal(typeof s['player.heart-rate'], 'number');
  assert.equal(typeof s['env.breathable'], 'boolean');
  assert.equal(s['weapons.count'], 4);
  assert.deepEqual(s['weapons.list'], ['KLWE_LaserRepeater_S5_1', 'KLWE_LaserRepeater_S5_2', 'KLWE_LaserRepeater_S5_3', 'KLWE_LaserRepeater_S5_4']);
  assert.deepEqual(s['weapons.preset-list'], ['true', 'true', 'true', 'true']);
  assert.equal(typeof s['flight.atmosphere'], 'number');
  assert.equal(typeof s['perf.fps'], 'number');
  assert.equal(s['perf.vram-total'], 8000);
  assert.equal(s['perf.shard'], 'shard');
});

test('each group has a label in every language, and keys of its own', () => {
  for (const [id, label] of Object.entries(GROUPS)) {
    assert.deepEqual(Object.keys(label).sort(), ['en', 'es', 'fr', 'pt']);
    for (const text of Object.values(label)) assert.ok(text.length <= 60, text);
    assert.ok(STATE.some((s) => s.group === id), id);
  }
  assert.ok(STATE.every((s) => !s.group || GROUPS[s.group]));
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

function personalFrame() {
  const frame = structuredClone(frames.find((f) => f.vehicle));
  Object.assign(frame.actor.state, {
    player_name: 'SecretPilot', uec_balance: 987654321, seat_name: 'SecretSeat', crime_stat: 3,
    location: { hierarchy: [{ id: 's', display_name: 'Stanton' }, { id: 'a', display_name: 'SecretPlace' }], jurisdiction: { id: 'j', display_name: 'SecretLaw' }, armistice_zone: true },
  });
  frame.game.debug = { fps: 60.04, ping_ms: 33.3, shard_id: 'SecretShard', shard_name: 'SecretShardName', network: { ping_ms: 33.3, bits_per_second_in: 120400 } };
  return frame;
}

test('account, location and debug stay null unless their group is on', () => {
  const s = toState(personalFrame());
  const out = JSON.stringify(s);
  for (const secret of ['Secret', '987654321', 'Stanton']) assert.ok(!out.includes(secret), secret);
  for (const { id, group } of STATE) if (group) assert.equal(s[id], null, id);
  assert.equal(s['player.armistice'], true); // not personal: the MFD has always shown it
});

test('with the personal group on: the account and where the player is', () => {
  const s = toState(personalFrame(), { personal: true });
  assert.equal(s['player.name'], 'SecretPilot');
  assert.equal(s['player.uec'], 987654321);
  assert.equal(s['player.crimestat'], 3);
  assert.equal(s['player.seat'], 'SecretSeat');
  assert.deepEqual(s['location.path'], ['Stanton', 'SecretPlace']);
  assert.equal(s['location.place'], 'SecretPlace');
  assert.equal(s['location.jurisdiction'], 'SecretLaw');
  assert.equal(s['perf.fps'], null); // the other group is still off
});

test('with the perf group on: the debug statistics', () => {
  const s = toState(personalFrame(), { perf: true });
  assert.equal(s['perf.fps'], 60);
  assert.equal(s['perf.ping'], 33);
  assert.equal(s['perf.net-in'], 120);
  assert.equal(s['perf.shard'], 'SecretShardName');
  assert.equal(s['perf.gpu-ms'], null); // not sent
  assert.equal(s['player.name'], null);
});

const actor = (state, extra = {}) => ({ game: { state: 'GAME_STATE_IN_GAME' }, actor: { state }, ...extra });

test('the contract: its details come once per revision and are kept', () => {
  const convert = createState();
  const details = { contract_id: 'c1', title: 'Deliver', giver_name: 'Someone', current_objective: { text: 'Go there' }, objectives_completed: 1, objectives_total: 3, ends_at_unix_ms: '1767229200000' };
  let s = convert(actor({ tracked_contract: { revision: 1, details } }));
  assert.deepEqual([s['contract.active'], s['contract.title'], s['contract.giver'], s['contract.objective'], s['contract.done'], s['contract.total'], s['contract.ends-at']], [true, 'Deliver', 'Someone', 'Go there', 1, 3, 1767229200000]);
  s = convert(actor({ tracked_contract: { revision: 1 } }));
  assert.equal(s['contract.title'], 'Deliver'); // kept
  s = convert(actor({ tracked_contract: { revision: 2 } }));
  assert.deepEqual([s['contract.active'], s['contract.title']], [true, null]); // changed, details not here yet
  s = convert(actor({ tracked_contract: { revision: 2, details: { ...details, objectives_completed: 2 } } }));
  assert.equal(s['contract.done'], 2);
  s = convert(actor({}));
  assert.deepEqual([s['contract.active'], s['contract.title']], [false, null]); // not tracked any more
  s = convert(actor({ tracked_contract: { revision: 2 } }));
  assert.equal(s['contract.title'], null); // tracked again: wait for its details
  assert.equal(convert({})['contract.active'], null); // no player
});

test('events: the last one and a count, once per frame', () => {
  const convert = createState();
  const ev = (sequence, ...types) => ({ header: { sequence }, events: { events: types.map((t) => ({ type: `GAME_EVENT_TYPE_ACTOR_${t}` })) } });
  assert.deepEqual([convert({})['event.last'], convert({})['event.count']], [null, 0]);
  let s = convert(ev(1, 'ENTER_SEAT'));
  assert.deepEqual([s['event.last'], s['event.count']], ['enter-seat', 1]);
  s = convert(ev(1, 'ENTER_SEAT')); // the same frame again
  assert.equal(s['event.count'], 1);
  s = convert(ev(2, 'DOWNED', 'DEAD'));
  assert.deepEqual([s['event.last'], s['event.count']], ['dead', 3]);
  s = convert({ header: { sequence: 3 } });
  assert.deepEqual([s['event.last'], s['event.count']], ['dead', 3]); // stays until the next one
  assert.equal(convert(ev(4, 'UNSPECIFIED'))['event.count'], 3);
});

test('weapons: names without entity ids, and one flag per weapon', () => {
  const s = toState({ weapons: { preset_index: 2, preset_name: 'Guns', settings: { use_lag_pips: true, magnified_ui: true }, weapons: [
    { name: 'Gun_A_123456789', is_powered: true, ready_to_fire: true, contained_in_preset: true },
    { name: 'Gun_B', is_powered: true },
    { name: 'Gun_A_123456790' },
  ] } });
  assert.deepEqual(s['weapons.list'], ['Gun_A', 'Gun_B', 'Gun_A']);
  assert.deepEqual(s['weapons.powered-list'], ['true', 'true', 'false']);
  assert.deepEqual(s['weapons.ready-list'], ['true', 'false', 'false']);
  assert.deepEqual(s['weapons.preset-list'], ['true', 'false', 'false']);
  assert.deepEqual([s['weapons.count'], s['weapons.powered'], s['weapons.ready'], s['weapons.preset-index']], [3, 2, 1, 2]);
  assert.deepEqual([s['weapons.pip-lag'], s['weapons.magnified-ui'], s['weapons.pip-single']], [true, true, false]);
});

test('vitals and surroundings', () => {
  const s = toState({ actor: {
    vitals: { oxygen: { current: 0.5, max: 1 }, hunger: { current: 20, max: 80 }, body_temperature: { current: 37.26, max: 100 }, heart_rate: 88.6, gravity: 0.381, pressure: 0.0049, intoxication_level: 2 },
    environment: { external_temperature: -120.44, ambient_radiation_rate: 0.123, breathable_atmosphere: false },
    state: {},
  } });
  assert.deepEqual(['oxygen', 'hunger', 'thirst', 'body-temp', 'heart-rate', 'gravity', 'pressure', 'intoxication'].map((k) => s[`player.${k}`]), [50, 25, null, 37.3, 89, 0.38, 0, 2]);
  assert.deepEqual([s['env.temperature'], s['env.radiation'], s['env.breathable']], [-120.4, 0.12, false]);
});
