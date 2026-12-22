// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// Runs connector/connector.mjs in a worker with a stand-in for LibreShard's window.Connector: gRPC
// through @grpc/grpc-js, everything else as messages to the test. Like LibreShard, it only lets
// the connector reach the manifest's destination, and gives failures and stream ends as plain
// { code, status, message } objects.

import { parentPort, workerData } from 'node:worker_threads';
import grpc from '@grpc/grpc-js';

const settings = workerData.settings;
const allowed = `grpc://127.0.0.1:${settings.port}`;
const post = (msg) => parentPort.postMessage(msg);
const handlers = new Map();
let client = null;

const metadataOf = (obj = {}) => { const md = new grpc.Metadata(); for (const [k, v] of Object.entries(obj)) md.set(k, v); return md; };
const endOf = (e) => ({ code: grpc.status[e.code] || 'UNKNOWN', status: e.code, message: e.details || e.message || '', metadata: {} });
const raw = [(b) => Buffer.from(b), (b) => new Uint8Array(b)];

function target(url) {
  if (url !== allowed) return null;
  client = client || new grpc.Client(url.slice('grpc://'.length), grpc.credentials.createInsecure());
  return client;
}

globalThis.Connector = {
  settings: async () => ({ ...settings }),
  onAction: (id, fn) => handlers.set(id, fn),
  setState: (values) => post({ type: 'state', values }),
  setStatus: (status, message = '') => post({ type: 'status', status, message }),
  log: (...a) => post({ type: 'log', level: 'info', text: a.join(' ') }),
  warn: (...a) => post({ type: 'log', level: 'warn', text: a.join(' ') }),
  error: (...a) => post({ type: 'log', level: 'error', text: a.join(' ') }),
  grpc: {
    unary(url, method, bytes, options = {}) {
      post({ type: 'call', method });
      const c = target(url);
      if (!c) return Promise.reject({ code: 'notDeclared', message: 'Not declared', metadata: {} });
      return new Promise((resolve, reject) => {
        c.makeUnaryRequest(`/${method}`, ...raw, bytes, metadataOf(options.metadata), { deadline: Date.now() + (options.timeout || 30000) }, (e, message) => {
          if (e) reject(endOf(e)); else resolve({ message, metadata: {} });
        });
      });
    },
    stream(url, method, bytes, options = {}) {
      post({ type: 'open', method });
      const listeners = { message: [], end: [] };
      const emit = (event, arg) => { for (const cb of listeners[event]) cb(arg); };
      let ended = false;
      const end = (e) => { if (!ended) { ended = true; emit('end', e); } };
      const c = target(url);
      let call = null;
      if (!c) setTimeout(() => end({ code: 'notDeclared', message: 'Not declared', metadata: {} }));
      else {
        call = c.makeServerStreamRequest(`/${method}`, ...raw, bytes, metadataOf(options.metadata), {});
        call.on('data', (m) => { if (!ended) emit('message', m); });
        call.on('error', (e) => end(endOf(e)));
        call.on('status', (s) => end(endOf(s)));
      }
      return {
        on: (event, cb) => listeners[event] && listeners[event].push(cb),
        cancel: () => { post({ type: 'cancel', method }); if (call) call.cancel(); },
      };
    },
  },
};

// The test runs an action as a shard's button would
parentPort.on('message', async (msg) => {
  if (msg.type !== 'action') return;
  const fn = handlers.get(msg.id);
  if (!fn) return post({ type: 'reply', req: msg.req, ok: false, error: `No handler for "${msg.id}"` });
  try {
    const r = await fn({ value: undefined, params: {} });
    if (r === false || (r && r.ok === false)) post({ type: 'reply', req: msg.req, ok: false, error: String((r && r.error) || '') });
    else post({ type: 'reply', req: msg.req, ok: true });
  } catch (e) {
    post({ type: 'reply', req: msg.req, ok: false, error: String((e && e.message) || e) });
  }
});

post({ type: 'actions', ids: [] });
await import('../../connector/connector.mjs');
post({ type: 'actions', ids: [...handlers.keys()] });
