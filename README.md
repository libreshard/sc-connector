# Star Citizen connector for LibreShard

> **Unofficial.** This is an independent, free community project. It is neither endorsed nor
> supported by Roberts Space Industries (RSI) or Cloud Imperium Games.

A [LibreShard](https://github.com/libreshard/libreshard) connector for Star Citizen. It reads the
game's own telemetry service (Game Telemetry) on your PC, so your shards on the tablet can show your
ship's state: landing gear, lights, power, shields, quantum drive, warnings and more. Shard buttons
can also run game actions through it, such as lights, doors, gear and flight modes, without key
bindings.

It needs LibreShard 0.8.1 or newer. It is free and always will be: there are no paid features and
no ads.

## Set it up

1. In Star Citizen, open **Options > Comms, FOIP, VR & Head Tracking** and scroll to the end.
2. Set **Game Telemetry** to **Yes**. To let shard buttons run game actions, also set **Game
   Telemetry Actions** to **Yes**. Leave **Local Services Access** on **Local Only**: the connector
   runs on the same PC.
3. Click **Game Telemetry Passphrase** to copy the passphrase.
4. In LibreShard on the PC, install `star-citizen-<version>.libreshard` (from this repository's
   releases), open the connector's settings and paste the passphrase.

The status in LibreShard says **Connected to Star Citizen** once you're in the game. If you click
**Regenerate** in the game, paste the new passphrase into the settings again.

## What shards can use

### State

A shard uses these keys with `"connector": "star-citizen"`. A key is `null` when it doesn't apply
(for example `ship.*` while you're on foot). Booleans unless noted.

| Group | Keys |
|---|---|
| game | `state` (string: `menu`, `loading`, `in-game`), `menu-open` |
| player | `locomotion` (string: `on-foot`, `eva`, `seated`), `seated`, `role` (string: `pilot`, `gunner`, `crew`), `mode` (string: operator mode, such as `flight`, `combat`, `quantum`, `mining`), `health` (%), `armistice` |
| ship | `present`, `name` (string: the model), `manufacturer` (string), `type` (string), `health` (%), `lights`, `doors-open`, `doors-locked`, `landed`, `gear` (string: `retracted`, `deploying`, `deployed`, `retracting`), `gear-down`, `vtol` (string), `vtol-on`, `transform` (string), `mode` (string: `nav`, `scm`, `stealth`), `mode-spooled`, `night-vision` |
| flight | `coupled`, `esp`, `gsafe`, `cruise`, `speed-limiter`, `proximity-assist`, `proximity-assist-landing`, `stability`, `core`, `gravity-compensation`, `wind-compensation`, `command`, `speed` (m/s), `altitude` (m), `radar-altitude` (m), `vertical-speed` (m/s), `heading` (°), `g`, `boost` (%), `boosting` |
| fuel | `hydrogen` (%), `quantum` (%) |
| power | `ship`, `engines`, `weapons`, `shields`, `coolers`, `life-support`, `gravity`, `sensors` |
| shields | `level`, `front`, `back`, `left`, `right` (%) |
| quantum | `state` (string: `off`, `idle`, `aligning`, `traveling`, `cooldown`), `spool` (%), `calibration` (%), `destination` (string), `eta` (s), `distance` (km) |
| warn | `pwr`, `wpn`, `thr`, `shld`, `cool`, `qdrv`, `radr`, `prox`, `hit`, `misl` (string: `nominal`, `off`, `minor`, `minor-flashing`, `major`, `major-flashing`), `caution` (any minor or major), `master` (any major) |
| weapons | `preset` (string), `ready` (number), `gimbals-locked`, `staggered` |
| cm | `decoys`, `noise` (countermeasures left) |
| turret | `night-vision` |

The labels of every key, in English, Spanish, French and Portuguese, are in
[connector/manifest.json](connector/manifest.json).

### Actions

| Group | Actions |
|---|---|
| Lights | `lights.toggle`, `lights.on`, `lights.off` |
| Doors | `doors.toggle`, `doors.open`, `doors.close`, `doors.lock-toggle`, `doors.lock`, `doors.unlock`, `ports.lock-toggle` |
| Seat and modes | `mode.next`, `mode.previous`, `mode.flight`, `mode.guns`, `mode.quantum`, `mode.scan`, `mode.mining`, `mode.salvage`, `mode.refuel`, `turret.remote-1`, `turret.remote-2`, `turret.remote-3`, `night-vision.toggle` |
| Ship | `ship.flight-ready`, `gear.toggle`, `gear.down`, `gear.up`, `vtol.toggle`, `transform.cycle`, `master-mode.cycle`, `master-mode.nav`, `master-mode.scm`, `hud.advanced-toggle` |
| Power | `power.toggle`, `power.on`, `power.off`, `power.engines-toggle`, `power.shields-toggle`, `power.weapons-toggle` |
| Flight assists | `flight.decoupled-toggle`, `flight.gsafe-toggle`, `flight.esp-toggle`, `flight.speed-limiter-toggle`, `flight.speed-limiter-up`, `flight.speed-limiter-down`, `flight.proximity-assist-toggle`, `flight.stability-toggle`, `flight.core-toggle`, `flight.gravity-compensation-toggle`, `flight.wind-compensation-toggle`, `flight.command-toggle`, `flight.gmeter-reset`, `flight.throttle-mode` |
| Quantum, scanning and comms | `quantum.engage`, `scan.ping`, `scan.trigger`, `scan.focus-up`, `scan.focus-down`, `comms.atc`, `comms.atc-loading`, `comms.docking`, `comms.hail` |
| Weapons | `weapons.gimbals-toggle`, `weapons.staggered-toggle`, `weapons.pip-lead-lag`, `weapons.pip-combined`, `weapons.pip-fade`, `weapons.precision-lines` |
| Mining | `mining.laser-type`, `mining.module-1`, `mining.module-2`, `mining.module-3`, `mining.permanent-modifier`, `mining.jettison` |
| Salvage | `salvage.gimbal-mode`, `salvage.gimbal-reset`, `salvage.spacing-up`, `salvage.spacing-down`, `salvage.spacing-axis`, `salvage.focus-all`, `salvage.focus-left`, `salvage.focus-right`, `salvage.focus-fracture`, `salvage.focus-disintegrate`, `salvage.modifier-focused`, `salvage.modifier-left`, `salvage.modifier-right`, `salvage.modifier-structural`, `tractor.farther`, `tractor.closer` |
| Player | `player.mobiglas`, `player.starmap`, `player.helmet`, `player.flashlight`, `player.visor-wipe` |

An action runs only when you press a button that has it. **Shards must never run Star Citizen
actions on their own**, for example when the telemetry changes: RSI's terms allow a display to
update from telemetry, but never to trigger a gameplay action.

## Limitations

- Only the actions the game offers to telemetry clients. Firing, targeting, missiles and most
  combat controls aren't among them: bind those to keys in a shard as usual.
- No held actions yet: each action is one press.
- The game refuses the same action again within 200 ms, while a menu or a cutscene is open, and
  when **Game Telemetry Actions** is off. The button shows the reason.
- Some actions only work in some states, and there the game still answers OK. `mode.flight` only
  works in NAV master mode: in SCM the seat stays in its mode (tried in 5.0). Entering NAV switches
  to `quantum` mode, and back in SCM the seat goes to `combat`.
- Ship data is only there while you control a vehicle, and some values only near a planet
  (`altitude`) or with a quantum fuel tank (`fuel.quantum`).
- RSI may change the telemetry service in a game update. The connector says in its log which of its
  actions the running game doesn't offer.

## Your data

- **What it reads:** the telemetry the game sends about your own character and vehicle. It uses
  only what the keys above show; it ignores your name, money, location, seat, contract, crime
  stat and the debug statistics, and never publishes them.
- **Where it goes:** from the game to LibreShard on the same PC (127.0.0.1), and from LibreShard
  to the tablets you paired with it on your local network, for the shards that use these keys.
  Nothing goes to the internet, to us or to RSI. There are no analytics.
- **How long it's kept:** only in memory, while the connector runs. None of it is written to
  disk, and the connector's log holds connection messages, not telemetry.
- **The passphrase:** LibreShard keeps it encrypted on your PC (with Windows' data protection) and
  only sends it to the game.
- **Deleting it:** uninstalling the connector in LibreShard deletes its settings and the
  passphrase. Clicking **Regenerate** in the game makes the old passphrase useless.

Questions, problems and privacy requests: **libreshard@gmail.com**, or an issue in this
repository. Please don't post your passphrase.

## Development

```sh
npm ci
npm test                 # wire format, state, manifest and the whole connector against a fake game
npm run fake-game        # a stand-in for the game's telemetry on 127.0.0.1:2942 (passphrase: test-passphrase)
npm run manifest         # writes connector/manifest.json from the tables
npm run pack             # writes dist/star-citizen-<version>.libreshard
node tools/check-with-app.mjs <libreshard checkout>   # checks the package as LibreShard's installer does
```

- `connector/connector.mjs`: the connector (gRPC through `Connector.grpc`, no npm packages).
- `connector/wire.mjs`: a small Protocol Buffers decoder and encoder.
- `connector/schema.mjs`: the SDK's messages as a table; `npm run schema` writes it from `proto/`.
- `connector/state.mjs` and `connector/actions.mjs`: the keys and actions shards see. Their ids
  are stable: a new game version changes how they're filled, not their names.
- `tools/sanitize-recording.mjs`: turns a recording of frames into a test fixture with nothing
  personal in it.

For a new SDK version: replace `proto/`, run `npm run schema` and `npm test`, and check the new
fields and actions.

To release: raise `version` in `package.json` (and `package-lock.json`), run `npm run manifest`, add
the version to `CHANGELOG.md` and push a tag `v<version>` on `main`. The release workflow tests the
connector, builds the package from the tag, checks it with LibreShard (the release in
`app-version.txt`) and creates a draft release with the file and `SHA256SUMS.txt`, which a
maintainer reviews and publishes. The package is reproducible: `npm ci && npm run pack` on the tag
gives the same sha256.

Contributions are welcome. Sign off every commit (`git commit -s`): it certifies the
[Developer Certificate of Origin](https://developercertificate.org/).

## Licence

Apache-2.0, except the Star Citizen SDK material (the protos, the schema generated from them and
the recorded test frames), which is under the Star Citizen Developer Terms. See [NOTICE](NOTICE)
and [LICENSES/](LICENSES/).
