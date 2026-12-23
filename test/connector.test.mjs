// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// The whole connector against the fake game (tools/fake-game.mjs), over real gRPC.

import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { Worker } from 'node:worker_threads';
import { startFakeGame } from '../tools/fake-game.mjs';
import { ACTIONS } from '../connector/actions.mjs';

const PASS = 'correct horse battery staple';

function startConnector(settings) {
  const worker = new Worker(new URL('./helpers/connector-worker.mjs', import.meta.url), { workerData: { settings } });
  const c = { state: {}, statuses: [], logs: [], opens: 0, calls: [], actions: [], replies: new Map(), seq: 0, waiters: new Set() };
  const check = () => { for (const w of [...c.waiters]) if (w.pred()) { c.waiters.delete(w); w.resolve(); } };
  worker.on('message', (m) => {
    if (m.type === 'state') Object.assign(c.state, m.values);
    if (m.type === 'status') c.statuses.push(m);
    if (m.type === 'log') c.logs.push(m.text);
    if (m.type === 'open') c.opens++;
    if (m.type === 'call') c.calls.push(m.method.split('/')[1]);
    if (m.type === 'actions') c.actions = m.ids;
    if (m.type === 'reply') { c.replies.get(m.req)(m); c.replies.delete(m.req); }
    check();
  });
  worker.on('error', (e) => { c.error = e; });
  c.status = () => c.statuses.at(-1) || {};
  c.until = (pred, ms = 5000, what = 'condition') => new Promise((resolve, reject) => {
    if (pred()) return resolve();
    const w = { pred, resolve: () => { clearTimeout(timer); resolve(); } };
    const timer = setTimeout(() => { c.waiters.delete(w); reject(new Error(`Timed out waiting for ${what}; status ${JSON.stringify(c.status())}`)); }, ms);
    c.waiters.add(w);
  });
  c.action = (id) => new Promise((resolve) => { const req = ++c.seq; c.replies.set(req, resolve); worker.postMessage({ type: 'action', id, req }); });
  c.stop = () => worker.terminate();
  return c;
}

const freePort = () => new Promise((resolve) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('connects, publishes the game\'s state and runs actions', async (t) => {
  const game = await startFakeGame({ port: 0, passphrase: PASS });
  const c = startConnector({ passphrase: PASS, port: game.port });
  t.after(async () => { await c.stop(); await game.close(); });

  await c.until(() => c.status().status === 'connected', 5000, 'connected');
  assert.deepEqual(c.actions.sort(), ACTIONS.map((a) => a.id).sort());
  await c.until(() => c.state['ship.present'] === true, 5000, 'a ship');
  assert.equal(c.state['ship.name'], 'RSI Constellation Mk V Centaurus');
  assert.equal(c.state['game.state'], 'in-game');
  assert.ok(c.calls.includes('ListTriggerableActions'));

  assert.deepEqual(await c.action('lights.on'), { type: 'reply', req: c.seq, ok: true });
  assert.deepEqual(game.triggered, ['v_lights_on']);
  await c.until(() => c.state['ship.lights'] === true, 5000, 'lights on');
  assert.equal((await c.action('lights.toggle')).ok, true);
  await c.until(() => c.state['ship.lights'] === false, 5000, 'lights off');
  assert.deepEqual(game.triggered, ['v_lights_on', 'v_lights']);
  // No action ran that a button didn't ask for
  assert.equal(c.calls.filter((x) => x === 'TriggerGameAction').length, 2);
});

test('the performance statistics only with their setting on', async (t) => {
  const game = await startFakeGame({ port: 0, passphrase: PASS });
  const off = startConnector({ passphrase: PASS, port: game.port });
  const on = startConnector({ passphrase: PASS, port: game.port, perf: true });
  t.after(async () => { await off.stop(); await on.stop(); await game.close(); });
  await on.until(() => typeof on.state['perf.fps'] === 'number', 5000, 'perf.fps');
  await off.until(() => off.state['game.mode'] === 'SC_Default', 5000, 'the game mode');
  assert.ok(!Object.keys(off.state).some((k) => k.startsWith('perf.') && off.state[k] !== null));
  assert.equal(on.state['player.name'] ?? null, null); // the other group is still off
});

test('an action this game version doesn\'t have is refused without asking the game', async (t) => {
  const game = await startFakeGame({ port: 0, passphrase: PASS, actions: ACTIONS.map((a) => a.game).filter((g) => g !== 'v_vtol_toggle') });
  const c = startConnector({ passphrase: PASS, port: game.port });
  t.after(async () => { await c.stop(); await game.close(); });
  await c.until(() => c.status().status === 'connected', 5000, 'connected');
  await c.until(() => c.logs.some((l) => l.includes('v_vtol_toggle')), 3000, 'the missing actions logged');
  const r = await c.action('vtol.toggle');
  assert.equal(r.ok, false);
  assert.match(r.error, /doesn't have/);
  assert.deepEqual(game.triggered, []);
});

test('a wrong passphrase: an error, and no more tries', async (t) => {
  const game = await startFakeGame({ port: 0, passphrase: PASS });
  const c = startConnector({ passphrase: 'wrong', port: game.port });
  t.after(async () => { await c.stop(); await game.close(); });
  await c.until(() => c.status().status === 'error', 5000, 'an error');
  assert.match(c.status().message, /refused the passphrase/);
  await sleep(2500);
  assert.equal(c.opens, 1);
  assert.equal(c.status().status, 'error');
  assert.equal((await c.action('lights.on')).ok, false);
  assert.deepEqual(game.triggered, []);
});

test('a passphrase that can\'t be one is refused before connecting', async (t) => {
  const c = startConnector({ passphrase: 'not\u00e9ascii', port: 2942 });
  t.after(() => c.stop());
  await c.until(() => c.status().status === 'error', 3000, 'an error');
  assert.match(c.status().message, /isn't a Star Citizen passphrase/);
  assert.equal(c.opens, 0);
});

test('no passphrase: says where to find it, and connects to nothing', async (t) => {
  const c = startConnector({ port: 2942 });
  t.after(() => c.stop());
  await c.until(() => c.status().status === 'error', 3000, 'an error');
  assert.match(c.status().message, /Game Telemetry/);
  const r = await c.action('lights.on');
  assert.equal(r.ok, false);
  assert.equal(c.opens, 0);
  assert.equal(c.calls.length, 0);
});

test('waits for the game, connects when it starts, and clears the state when it closes', async (t) => {
  const port = await freePort();
  const c = startConnector({ passphrase: PASS, port });
  let game = null;
  t.after(async () => { await c.stop(); if (game) game.forceClose(); });

  await c.until(() => c.status().status === 'disconnected', 5000, 'disconnected');
  assert.match(c.status().message, /Waiting for Star Citizen/);
  const r = await c.action('lights.on');
  assert.equal(r.ok, false);
  assert.match(r.error, /isn't connected/);

  game = await startFakeGame({ port, passphrase: PASS });
  await c.until(() => c.status().status === 'connected', 6000, 'connected after the game started');
  await c.until(() => c.state['game.state'] === 'in-game', 3000, 'state');

  game.forceClose();
  game = null;
  await c.until(() => c.status().status === 'disconnected', 5000, 'disconnected after the game closed');
  assert.equal(c.state['game.state'], null);
  assert.equal(c.state['ship.present'], null);
});

test('a frozen stream is opened again', async (t) => {
  const game = await startFakeGame({ port: 0, passphrase: PASS });
  const c = startConnector({ passphrase: PASS, port: game.port });
  t.after(async () => { await c.stop(); await game.close(); });
  await c.until(() => c.state['game.state'] === 'in-game', 5000, 'state');
  assert.equal(c.opens, 1);
  game.freeze();
  await c.until(() => c.opens === 2, 6000, 'a second stream');
  assert.ok(c.logs.some((l) => /reconnecting/.test(l)));
  await c.until(() => c.state['game.state'] === 'in-game' && c.status().status === 'connected', 5000, 'state again');
});

test('the game\'s refusals reach the button as errors', async (t) => {
  const answers = { v_lights_on: 'TRIGGER_GAME_ACTION_STATUS_FILTERED', v_lights_off: 'TRIGGER_GAME_ACTION_STATUS_RATE_LIMITED', v_lights: 'TRIGGER_GAME_ACTION_STATUS_MAP_INACTIVE' };
  const game = await startFakeGame({ port: 0, passphrase: PASS, answer: (name) => answers[name] });
  const c = startConnector({ passphrase: PASS, port: game.port });
  t.after(async () => { await c.stop(); await game.close(); });
  await c.until(() => c.status().status === 'connected', 5000, 'connected');
  const on = await c.action('lights.on');
  assert.equal(on.ok, false);
  assert.match(on.error, /menu or a cutscene/);
  assert.match((await c.action('lights.off')).error, /too soon/);
  assert.match((await c.action('lights.toggle')).error, /isn't available right now/);
  assert.equal((await c.action('doors.toggle')).ok, true);
});
