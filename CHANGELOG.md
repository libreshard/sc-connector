# Changelog

All notable changes to the Star Citizen connector. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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

[Unreleased]: https://github.com/libreshard/sc-connector/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/libreshard/sc-connector/releases/tag/v1.0.0
