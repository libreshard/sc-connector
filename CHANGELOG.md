# Changelog

All notable changes to the Star Citizen connector. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] - 2026-12-22

Everything the game's telemetry sends, so anyone can build their own shard on it. Needs LibreShard
0.8.2, which takes up to 250 state keys.

### Added

- 47 state keys: your vitals (oxygen, food, water, body temperature, heart rate, gravity,
  pressure, intoxication) and surroundings (temperature, radiation, breathable air); the contract
  you track (title, giver, current objective, objectives done, when it ends); the game's events
  (spawn, death, downed, respawn, seats) as `event.last` and `event.count`; each weapon's name,
  power, readiness and preset, and the weapon settings (pips, precision lines, magnified UI,
  convergence); the HUD settings, peak G, air density, boost output and critical boost; shield
  emitters, the ship's class name and the game mode.
- Two settings, off by default: **Share account and location** (player name, aUEC, CrimeStat,
  seat, location and jurisdiction) and **Share performance stats** (frame times, video memory,
  ping, packet loss, the server's performance and shard, the universe clock). Off, their 24 keys
  stay `null`.

### Changed

- The label of `power.shields` says what it is: the shield generators.
- The test recording keeps the debug statistics, without the shard or the graphics card.

## [1.0.0] - 2026-12-22

The first release, for LibreShard 0.8.1.

### Added

- The connector: Star Citizen's Game Telemetry (SDK sc-5.0.4) as 85 state keys for shards (game,
  player, ship, flight assists and instruments, fuel, power, shields, quantum travel, warnings,
  weapons and countermeasures) and 95 game actions (lights, doors, operator and master modes,
  landing gear, power, flight assists, quantum, scanning, ATC, weapons, mining, salvage and the
  player's mobiGlas, helmet and flashlight). Needs LibreShard 0.8.1.
- Reconnects on its own when the game starts, closes or stops sending, and says why it can't
  connect: no passphrase, a wrong one, or the game or Game Telemetry not running.
- A fake game (`npm run fake-game`) and tests against it.

[Unreleased]: https://github.com/libreshard/sc-connector/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/libreshard/sc-connector/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/libreshard/sc-connector/releases/tag/v1.0.0
