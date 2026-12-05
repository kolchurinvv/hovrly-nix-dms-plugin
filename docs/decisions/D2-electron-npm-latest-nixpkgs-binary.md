# D2: Declare npm's latest Electron; run nixpkgs' Electron binary

- **Date:** 2026-12-05
- **Status:** amends D1
- **Decided by:** the user, who pointed to how kolchurin.dev runs Playwright
  on Nix as the way to handle Electron here.

## Context

D1 runs the app on nixpkgs' Electron. nixpkgs trails Electron's own
releases: at the pin, and on nixpkgs master, it ships 45.4.1, while npm's
latest stable is 45.6.1. The user wants the dependencies at their latest
stable versions.

The electron npm package doesn't hold the app's code. Inside Electron,
`require('electron')` is the runtime's built-in module. The package supplies
the binary that `node_modules/.bin/electron` runs, which it downloads the
first time anything resolves it, plus the TypeScript definitions, and the
Electron version that electron-builder packages. A binary downloaded on NixOS
is unpatched and won't run.

kolchurin.dev met the same gap with Playwright. Its first setup bound
`@playwright/test` to nixpkgs' `playwright-driver`, which held the npm
package back to whatever nixpkgs had. It moved to keeping `@playwright/test`
at npm's latest and handing it nixpkgs' Chromium through an environment
variable (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`), with downloads skipped.
Outside Nix, Playwright installs its own browser.

## Decision

- **`package.json` declares npm's latest stable Electron,** pinned exactly,
  whatever nixpkgs ships.
- **Nix runs nixpkgs' binary.** The dev shell sets
  `ELECTRON_OVERRIDE_DIST_PATH` to nixpkgs' Electron, so the npm package
  resolves to it and never downloads. `just start`, the Nix package and the
  tests run nixpkgs' Electron directly, as D1 says.
- **Outside Nix, the npm package downloads the Electron that `package.json`
  declares,** as `@playwright/test` does in kolchurin.dev's CI.
- **The declared Electron and nixpkgs' share a major version.** The major
  sets Electron's API, so code written against one runs on the other. When
  nixpkgs moves to a new major, `package.json` follows, and the code is
  checked against it (D1). When npm moves to a new major before nixpkgs
  does, `package.json` stays on nixpkgs' major, at that major's latest
  release.

## Consequences

- The dev shell and the Nix package may run a slightly older patch release
  than `package.json` names: 45.4.1 against 45.6.1 today. Fixes in between
  reach Nix only when nixpkgs ships them and the pin moves.
- A setup without Nix runs the declared version, and on NixOS that download
  fails to run, so on NixOS the dev shell is the only way to run the app.
- An Electron update has two parts: the npm package, which moves with npm,
  and the binary, which moves with the nixpkgs pin.

## Enforcement

`test/electron-version.test.js` runs the Electron in `ELECTRON`, nixpkgs'
in the dev shell and the Nix check, and fails unless `package.json` declares
an exact version on the same major. Nothing checks that the declared
version is npm's latest: the gate runs offline. Nothing in the gate checks
the dev shell's `ELECTRON_OVERRIDE_DIST_PATH`. The quarantine test forbids
tests from naming it.
