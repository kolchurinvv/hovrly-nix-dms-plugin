# D1: Develop in a Nix flake on tack pins, targeting nixpkgs' current Electron

- **Date:** 2026-12-04
- **Status:** accepted; amended by D2 and D3
- **Decided by:** the user: tack for the pins, the flake's outputs, a
  justfile, and modernizing the code. Which Electron to target the user left
  to the agent, as "whichever fits the vision of us updating the project
  best".

## Context

The repository holds upstream Hovrly's Electron app: Electron 13.1.0, with
build scripts for macOS only. The user wants one environment that carries
everything needed to work on the project, with its pins managed by tack and a
flake on top.

At the pin, nixpkgs ships Electron 41, 43, 44 and 45. Every other major,
Electron 13 included, is removed and fails to evaluate. The app's preload and
renderer use `electron.remote`, which Electron 14 removed, so it cannot work
on any of them unchanged. The options were:

- pin the official Electron 13 binary, which is end-of-life;
- port to `@electron/remote` now;
- build against current Electron and port the code as its own change.

The user plans to modernize the code.

## Decision

- **The flake is the development environment.** `nix develop` gives the tools
  (Node, Electron, tack, just, treefmt). `nix flake check` is the gate.
  `nix fmt` formats, and `packages.default` is the app. `just` wraps the
  everyday commands.
- **Its inputs are tack pins.** They live in `.tack/`, not in flake inputs,
  and there is no `flake.lock`. The flake threads `tackOverrides`, and
  `pins.toml` sets `recomposable = true`, so downstream tack projects can
  override the pins.
- **npm dependencies are pinned** by the tracked `package-lock.json`, and npm
  install scripts don't run.
- **The app targets nixpkgs' Electron at the pin,** the same one the dev shell
  and the package use. Electron 13 is not pinned. Porting off `electron.remote`
  is the first modernization change, and that change decides how to port.

## Consequences

- A tool the project needs goes into the dev shell, and a new source goes in
  as a tack pin (`tack add`). Pins move with `tack update`, and only when the
  user asks.
- New code targets the pinned Electron, never Electron 13's APIs.
- Until the port lands, the package builds, but the app can't work: its
  renderer depends on `electron.remote`. Nobody has started it to see how it
  fails, because startup contacts upstream's servers (#2), so how far startup
  gets is unknown.
- package.json keeps its macOS scripts (electron-builder `--mac`, a `codesign`
  postinstall), but the flake uses neither.
- Moving the nixpkgs pin can move Electron's major version, so check the app
  against the new one.

## Enforcement

`nix flake check` checks that the package builds, that the Nix files are
formatted, and that the agent kit is intact. The build only installs the
JavaScript and never loads it, so it passes on code that calls removed
Electron APIs: nothing enforces the Electron target yet. Nothing checks that
the app runs, and nothing stops a flake input from being added alongside the
tack pins.
