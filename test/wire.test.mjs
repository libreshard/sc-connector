// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// wire.mjs against protobufjs: what protobufjs encodes, wire.mjs decodes the same, and the other way.

import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import protobuf from 'protobufjs';
import schema from '../connector/schema.mjs';
import { decode, encode, WireError } from '../connector/wire.mjs';
import { loadFrames } from '../tools/fake-game.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = new protobuf.Root();
root.resolvePath = (_origin, target) => path.join(ROOT, 'proto', target);
root.loadSync('sc/game/telemetry/v1/api.proto', { keepCase: true });
root.resolveAll();
const type = (name) => root.lookupType(`sc.game.telemetry.v1.${name}`);

// protobufjs's encoding of a plain object (enums by name)
const pbEncode = (name, value) => type(name).encode(type(name).fromObject(value)).finish();
const pbDecode = (name, bytes) => type(name).toObject(type(name).decode(bytes), { enums: String, longs: Number });

test('decodes every fixture frame as protobufjs encoded it', () => {
  const frames = loadFrames();
  assert.ok(frames.length > 10);
  for (const frame of frames) {
    assert.deepEqual(decode(schema, 'TelemetryStreamResponse', pbEncode('TelemetryStreamResponse', frame)), frame);
  }
});

test('decodes negative numbers, 64-bit numbers, packed and unpacked repeated fields', () => {
  const value = {
    header: { sequence: 2 ** 40 + 7, game_time_unix_ms: 1767225600123 },
    actor: { vitals: { intoxication_level: -3, heart_rate: 72.5 }, state: { uec_balance: -1234567890123, crime_stat: 4294967295 } },
    vehicle: { state: { shields: { level: 0.5, faces: [0.25, 0.5, 0.75, 1] }, quantum_travel: { remaining_distance_m: 123456789.125 } } },
    weapons: { countermeasures: [{ type: 'COUNTERMEASURE_TYPE_DECOY', amount: 12 }, { type: 'COUNTERMEASURE_TYPE_NOISE', amount: 3 }] },
  };
  assert.deepEqual(decode(schema, 'TelemetryStreamResponse', pbEncode('TelemetryStreamResponse', value)), value);

  // The same repeated floats, unpacked (one tag each), as older encoders send them
  const unpacked = new protobuf.Writer();
  for (const f of [0.25, 0.5]) unpacked.uint32((2 << 3) | 5).float(f);
  assert.deepEqual(decode(schema, 'VehicleShields', unpacked.finish()), { faces: [0.25, 0.5] });
});

test('every scalar type, both ways, at its edges', () => {
  const SCALARS = ['double', 'float', 'int32', 'int64', 'uint32', 'uint64', 'sint32', 'sint64', 'fixed32', 'fixed64', 'sfixed32', 'sfixed64', 'bool', 'string'];
  const pb = new protobuf.Type('AllScalars');
  const mine = { messages: { AllScalars: {} }, enums: {} };
  SCALARS.forEach((t, i) => {
    pb.add(new protobuf.Field(t, i + 1, t));
    pb.add(new protobuf.Field(`${t}_list`, i + 101, t, 'repeated'));
    mine.messages.AllScalars[i + 1] = [t, t];
    mine.messages.AllScalars[i + 101] = [`${t}_list`, t, 'r'];
  });
  new protobuf.Root().add(pb);
  const big = Number.MAX_SAFE_INTEGER;
  const values = {
    double: [-1.5e300, 0.1], float: [-2.5, 3.25], int32: [-1, -(2 ** 31), 2 ** 31 - 1], int64: [-1, -big, big, -(2 ** 32)],
    uint32: [2 ** 32 - 1, 1], uint64: [big, 2 ** 32], sint32: [-1, -(2 ** 31), 2 ** 31 - 1], sint64: [-big, big, -1],
    fixed32: [2 ** 32 - 1], fixed64: [big], sfixed32: [-(2 ** 31), -1], sfixed64: [-big, -1], bool: [true], string: ['ñ €', 'x'],
  };
  const value = {};
  for (const t of SCALARS) { value[t] = values[t][0]; value[`${t}_list`] = values[t]; }
  const toNumbers = (o) => JSON.parse(JSON.stringify(pb.toObject(pb.decode(o), { longs: Number })));
  // protobufjs → wire.mjs
  assert.deepEqual(decode(mine, 'AllScalars', pb.encode(pb.fromObject(value)).finish()), value);
  // wire.mjs → protobufjs
  assert.deepEqual(toNumbers(encode(mine, 'AllScalars', value)), JSON.parse(JSON.stringify(value)));
  // and back
  assert.deepEqual(decode(mine, 'AllScalars', encode(mine, 'AllScalars', value)), value);
});

test('skips fields it does not know, of every wire type', () => {
  const w = new protobuf.Writer();
  w.uint32((99 << 3) | 2).string('from a newer game');
  w.uint32((5 << 3) | 0).bool(true);
  w.uint32((98 << 3) | 0).uint64(5);
  w.uint32((97 << 3) | 1).double(1.5);
  w.uint32((96 << 3) | 5).float(2.5);
  w.uint32((1 << 3) | 2).string('Ship');
  assert.deepEqual(decode(schema, 'VehicleState', w.finish()), { lights_enabled: true, name: 'Ship' });
});

test('an enum value from a newer game decodes as its number', () => {
  const w = new protobuf.Writer();
  w.uint32((1 << 3) | 0).uint32(77);
  assert.deepEqual(decode(schema, 'GameFrame', w.finish()), { state: 77 });
});

test('a message split in two parts is merged, as the spec says', () => {
  const a = pbEncode('TelemetryStreamResponse', { vehicle: { state: { name: 'Ship', lights_enabled: true } } });
  const b = pbEncode('TelemetryStreamResponse', { vehicle: { state: { health: 0.5 } } });
  const both = new Uint8Array([...a, ...b]);
  assert.deepEqual(decode(schema, 'TelemetryStreamResponse', both), { vehicle: { state: { name: 'Ship', lights_enabled: true, health: 0.5 } } });
});

test('throws a WireError on broken input', () => {
  const good = pbEncode('TelemetryStreamResponse', { vehicle: { state: { name: 'A long enough ship name' } } });
  assert.throws(() => decode(schema, 'TelemetryStreamResponse', good.subarray(0, good.length - 3)), WireError);
  assert.throws(() => decode(schema, 'TelemetryStreamResponse', new Uint8Array([0x08, 0xff, 0xff])), WireError);
  assert.throws(() => decode(schema, 'TelemetryStreamResponse', new Uint8Array([(1 << 3) | 7])), WireError);
});

test('encodes requests protobufjs reads back', () => {
  assert.deepEqual(pbDecode('TriggerGameActionRequest', encode(schema, 'TriggerGameActionRequest', { action_name: 'v_lights_on' })), { action_name: 'v_lights_on' });
  assert.deepEqual(pbDecode('TriggerGameActionRequest', encode(schema, 'TriggerGameActionRequest', { action_name: 'v_invoke_ping', hold_ms: 1500 })), { action_name: 'v_invoke_ping', hold_ms: 1500 });
  assert.equal(encode(schema, 'TelemetryStreamRequest', {}).length, 0);
  // And everything else wire.mjs can write: a whole frame
  for (const frame of loadFrames().slice(0, 5)) {
    assert.deepEqual(pbDecode('TelemetryStreamResponse', encode(schema, 'TelemetryStreamResponse', frame)), frame);
  }
});

test('decodes the responses the connector reads', () => {
  const list = { actions: [{ action_name: 'v_lights', category: 'lights_controller' }, { action_name: 'v_invoke_ping', category: 'spaceship_radar', holdable: true }] };
  assert.deepEqual(decode(schema, 'ListTriggerableActionsResponse', pbEncode('ListTriggerableActionsResponse', list)), list);
  const r = { status: 'TRIGGER_GAME_ACTION_STATUS_RATE_LIMITED', message: 'Slow down' };
  assert.deepEqual(decode(schema, 'TriggerGameActionResponse', pbEncode('TriggerGameActionResponse', r)), r);
  assert.deepEqual(decode(schema, 'TriggerGameActionResponse', new Uint8Array(0)), {});
});
