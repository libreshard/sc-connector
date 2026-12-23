// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Star Citizen for LibreShard: reads the game's telemetry (its local gRPC API, Options > Game
// Telemetry, under Comms, FOIP, VR & Head Tracking) and publishes it as state for shards, and runs game actions when the player presses a
// button that has one. Unofficial: not made or endorsed by Cloud Imperium Games.
//
// - TelemetryStream sends a whole frame about 19 times a second. Each frame is decoded with the
//   SDK's schema (schema.mjs, wire.mjs) and turned into our own keys (state.mjs); only what changed
//   goes out.
// - TriggerGameAction runs one of actions.mjs's actions. Only when a shard asks for it: telemetry
//   never runs an action by itself.
// - Every call carries the passphrase the game shows, as "authorization: Bearer <passphrase>".

import schema from './schema.mjs';
import { decode, encode } from './wire.mjs';
import { STATE, createState } from './state.mjs';
import { ACTIONS } from './actions.mjs';

const SERVICE = 'sc.game.telemetry.v1.GameTelemetryService';
const RETRY_MS = [2000, 5000, 10000, 30000]; // while the game is closed, then every 30 s
const STALL_MS = 3000; // no new frame for this long: the stream is stuck, open it again
const ACTION_TIMEOUT_MS = 2000;
const OPTIONS = 'Options > Comms, FOIP, VR & Head Tracking';

const settings = await Connector.settings();
const passphrase = String(settings.passphrase || '').trim();
const url = `grpc://127.0.0.1:${settings.port || 2942}`;
const metadata = { authorization: `Bearer ${passphrase}` };
// The groups the player chose to share (off unless turned on; a change restarts the connector)
const share = { personal: settings.personal === true, perf: settings.perf === true };

let stream = null; // the open TelemetryStream, or null
let connected = false; // a frame has arrived on this stream
let lastSequence = -1;
let lastFrameAt = 0;
let failures = 0;
let retryTimer = null;
let stopped = false; // the passphrase was refused: nothing more until the settings change
let available = null; // the game's action names (ListTriggerableActions), or null if unknown
let toState = createState(share); // a new one per stream: the game sends some things once per client

/* ---------- State ---------- */

const sent = {};
function publish(values) {
  const changed = {};
  for (const [key, value] of Object.entries(values)) {
    if (sent[key] !== value) { sent[key] = value; changed[key] = value; }
  }
  if (Object.keys(changed).length) Connector.setState(changed);
}
const clearState = () => publish(Object.fromEntries(STATE.map((s) => [s.id, null])));

/* ---------- The stream ---------- */

function refused() {
  stopped = true;
  closeStream();
  clearState();
  Connector.setStatus('error', `Star Citizen refused the passphrase: copy it again from ${OPTIONS} (it changes when you regenerate it)`);
}

function closeStream() {
  if (!stream) return;
  const s = stream;
  stream = null;
  connected = false;
  s.cancel();
}

function retry(delay) {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(open, delay);
}

// The stream ended or couldn't start: why, and when to try again
function onEnd(end) {
  stream = null;
  connected = false;
  clearState();
  if (end.code === 'UNAUTHENTICATED') return refused();
  if (end.code === 'notDeclared' || end.code === 'badUrl') {
    // Only if the manifest and this file disagree
    Connector.setStatus('error', `LibreShard refused the connection (${end.code})`);
    return;
  }
  if (end.code === 'RESOURCE_EXHAUSTED') {
    // After a burst of wrong passphrases (from any program) the game refuses every call for up to
    // a second
    Connector.setStatus('disconnected', 'Star Citizen is briefly refusing calls after wrong passphrases; trying again');
    return retry(RETRY_MS[0]);
  }
  const delay = RETRY_MS[Math.min(failures, RETRY_MS.length - 1)];
  failures++;
  // Not running, or closing (it ends the stream as it quits): wait for it. Anything else is news.
  const waiting = ['UNAVAILABLE', 'OK', 'CANCELLED'].includes(end.code);
  Connector.setStatus('disconnected', waiting
    ? `Waiting for Star Citizen (is it running, with Game Telemetry on in ${OPTIONS}?)`
    : `Star Citizen closed the telemetry (${end.code || 'error'}${end.message ? `: ${end.message}` : ''}); trying again`);
  if (!waiting) Connector.warn(`The telemetry stream ended: ${end.code || 'error'} ${end.message || ''}`);
  retry(delay);
}

function onFrame(bytes) {
  let frame;
  try {
    frame = decode(schema, 'TelemetryStreamResponse', bytes);
  } catch (e) {
    Connector.warn('A telemetry frame could not be read:', e.message);
    return;
  }
  const sequence = (frame.header && frame.header.sequence) || 0;
  // A frame that repeats the last one isn't progress: a frozen game sends the same one again
  if (sequence !== lastSequence) { lastSequence = sequence; lastFrameAt = Date.now(); }
  if (!connected) {
    connected = true;
    failures = 0;
    Connector.setStatus('connected', 'Connected to Star Citizen');
  }
  publish(toState(frame));
}

async function listActions() {
  try {
    const r = await Connector.grpc.unary(url, `${SERVICE}/ListTriggerableActions`, new Uint8Array(0), { metadata, timeout: 5000 });
    const list = decode(schema, 'ListTriggerableActionsResponse', r.message).actions || [];
    available = new Set(list.map((a) => a.action_name));
    if (!available.size) Connector.log(`Star Citizen offers no actions: turn on Game Telemetry Actions in ${OPTIONS} to use them`);
    const missing = ACTIONS.filter((a) => !available.has(a.game)).map((a) => a.game);
    if (available.size && missing.length) Connector.log(`This game version doesn't offer: ${missing.join(', ')}`);
  } catch (e) {
    if (e && e.code === 'UNAUTHENTICATED') refused();
    // Anything else: the stream will say
  }
}

function open() {
  if (stopped) return;
  clearTimeout(retryTimer);
  if (failures === 0) Connector.setStatus('connecting', url.replace('grpc://', ''));
  lastSequence = -1;
  lastFrameAt = Date.now();
  toState = createState(share);
  const s = Connector.grpc.stream(url, `${SERVICE}/TelemetryStream`, new Uint8Array(0), { metadata });
  stream = s;
  // Events of a stream we closed ourselves don't count
  s.on('message', (bytes) => { if (stream === s) onFrame(bytes); });
  s.on('end', (end) => { if (stream === s) onEnd(end); });
  listActions();
}

// A stuck stream (no new frame for a while) is opened again
setInterval(() => {
  if (stream && connected && Date.now() - lastFrameAt > STALL_MS) {
    Connector.log('No telemetry for a while: reconnecting');
    closeStream();
    clearState();
    retry(0);
  }
}, 1000);

/* ---------- Actions ---------- */

const STATUS_ERRORS = {
  TRIGGER_GAME_ACTION_STATUS_UNKNOWN_ACTION: 'This game version doesn\'t have that action',
  TRIGGER_GAME_ACTION_STATUS_MAP_INACTIVE: 'That action isn\'t available right now (for example, outside a ship)',
  TRIGGER_GAME_ACTION_STATUS_RATE_LIMITED: 'Pressed again too soon: try again',
  TRIGGER_GAME_ACTION_STATUS_FAILED: 'Star Citizen couldn\'t run that action',
  TRIGGER_GAME_ACTION_STATUS_HOLD_NOT_ALLOWED: 'That action can\'t be held',
  TRIGGER_GAME_ACTION_STATUS_FILTERED: 'Star Citizen blocked that action right now (a menu or a cutscene is open)',
};

async function trigger(game) {
  if (stopped) return { ok: false, error: 'Star Citizen refused the passphrase' };
  if (!connected) return { ok: false, error: 'Star Citizen isn\'t connected' };
  if (available && available.size && !available.has(game)) return { ok: false, error: 'This game version doesn\'t have that action' };
  let r;
  try {
    r = await Connector.grpc.unary(url, `${SERVICE}/TriggerGameAction`, encode(schema, 'TriggerGameActionRequest', { action_name: game }), { metadata, timeout: ACTION_TIMEOUT_MS });
  } catch (e) {
    if (e && e.code === 'UNAUTHENTICATED') { refused(); return { ok: false, error: 'Star Citizen refused the passphrase' }; }
    if (e && ['FAILED_PRECONDITION', 'PERMISSION_DENIED', 'UNIMPLEMENTED'].includes(e.code)) return { ok: false, error: `Turn on Game Telemetry Actions in Star Citizen's ${OPTIONS}` };
    return { ok: false, error: `Star Citizen didn't run it (${(e && e.code) || 'error'}${e && e.message ? `: ${e.message}` : ''})` };
  }
  const res = decode(schema, 'TriggerGameActionResponse', r.message);
  if (res.status === 'TRIGGER_GAME_ACTION_STATUS_OK') return true;
  return { ok: false, error: STATUS_ERRORS[res.status] || res.message || `Star Citizen answered ${res.status || 'nothing'}` };
}

for (const a of ACTIONS) Connector.onAction(a.id, () => trigger(a.game));

/* ---------- Start ---------- */

if (!passphrase) {
  stopped = true;
  Connector.setStatus('error', `Copy the passphrase from Star Citizen (Game Telemetry Passphrase, in ${OPTIONS}) into this connector's settings`);
} else if (passphrase.length > 128 || !/^[\x21-\x7e]([\x20-\x7e]*[\x21-\x7e])?$/.test(passphrase)) {
  // Up to 128 printable ASCII characters
  stopped = true;
  Connector.setStatus('error', `That isn't a Star Citizen passphrase: copy it again from ${OPTIONS}`);
} else {
  open();
}
