// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// A stand-in for Star Citizen's telemetry API, to try the connector without the game: it serves the
// SDK's protos with @grpc/grpc-js, replays the fixture's frames in a loop, asks for the same
// passphrase and answers TriggerGameAction (the lights actions switch the lights in later frames).
//
//   node tools/fake-game.mjs [--port 2942] [--passphrase test-passphrase]

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import { ACTIONS } from '../connector/actions.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = path.join(root, 'test', 'fixtures', 'frames.ndjson');

export function loadFrames(file = FIXTURE) {
  return fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l).frame);
}

export function loadService() {
  const def = protoLoader.loadSync('sc/game/telemetry/v1/api.proto', {
    includeDirs: [path.join(root, 'proto')], keepCase: true, enums: String, longs: Number, defaults: false,
  });
  return grpc.loadPackageDefinition(def).sc.game.telemetry.v1.GameTelemetryService;
}

// Starts the fake game. `frames`: the frames to replay (the fixture's by default); `every`: ms
// between frames; `actions`: the game action names it offers (all of the connector's by default);
// `answer(name)`: a status to answer instead of OK. Resolves with { port, triggered (the game actions run, in order), lights, close() }.
export async function startFakeGame({ port = 2942, passphrase = 'test-passphrase', frames = loadFrames(), every = 52, actions, answer } = {}) {
  const Service = loadService();
  const names = actions || ACTIONS.map((a) => a.game);
  const game = { triggered: [], lights: null, streams: new Set() };
  const authorized = (call) => call.metadata.get('authorization')[0] === `Bearer ${passphrase}`;
  const deny = { code: grpc.status.UNAUTHENTICATED, details: 'Invalid passphrase' };

  const server = new grpc.Server();
  server.addService(Service.service, {
    ListTriggerableActions(call, done) {
      if (!authorized(call)) return done(deny);
      done(null, { actions: names.map((action_name) => ({ action_name, category: 'fake' })) });
    },
    TriggerGameAction(call, done) {
      if (!authorized(call)) return done(deny);
      const name = call.request.action_name;
      if (!names.includes(name)) return done(null, { status: 'TRIGGER_GAME_ACTION_STATUS_UNKNOWN_ACTION' });
      const status = answer && answer(name);
      if (status) return done(null, { status, message: 'From the fake game' });
      game.triggered.push(name);
      if (name === 'v_lights_on') game.lights = true;
      if (name === 'v_lights_off') game.lights = false;
      if (name === 'v_lights') game.lights = !game.lights;
      done(null, { status: 'TRIGGER_GAME_ACTION_STATUS_OK' });
    },
    TelemetryStream(call) {
      if (!authorized(call)) { call.destroy(Object.assign(new Error(deny.details), deny)); return; }
      let i = 0;
      let sequence = 1;
      const timer = setInterval(() => {
        const frame = structuredClone(frames[i++ % frames.length]);
        frame.header = { ...frame.header, sequence: sequence++ };
        const v = frame.vehicle && frame.vehicle.state;
        if (v && game.lights !== null) v.lights_enabled = game.lights;
        call.write(frame);
      }, every);
      const stop = () => { clearInterval(timer); game.streams.delete(stop); };
      game.streams.add(stop);
      call.on('cancelled', stop);
      call.on('close', stop);
    },
  });
  const bound = await new Promise((resolve, reject) => {
    server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), (e, p) => (e ? reject(e) : resolve(p)));
  });
  return {
    port: bound,
    get triggered() { return game.triggered; },
    get lights() { return game.lights; },
    // Stops sending frames on the open streams, keeping them open (a frozen game)
    freeze() { for (const stop of [...game.streams]) stop(); },
    close() {
      for (const stop of [...game.streams]) stop();
      return new Promise((resolve) => server.tryShutdown(() => resolve()));
    },
    forceClose() { for (const stop of [...game.streams]) stop(); server.forceShutdown(); },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
  const game = await startFakeGame({ port: Number(arg('--port', 2942)), passphrase: arg('--passphrase', 'test-passphrase') });
  console.log(`Fake Star Citizen telemetry on 127.0.0.1:${game.port}. Ctrl+C to stop.`);
  let seen = 0;
  setInterval(() => { while (seen < game.triggered.length) console.log('Action:', game.triggered[seen++]); }, 200);
}
