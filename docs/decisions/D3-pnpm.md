# D3: pnpm replaces npm as the package manager

- **Date:** 2026-12-05
- **Status:** amends D1
- **Decided by:** the user ("let's use pnpm", as a straight swap for npm,
  in the same pull request as the dependency update).

## Context

D1 pins the JavaScript dependencies with npm's `package-lock.json` and
builds the package with nixpkgs' `buildNpmPackage`. The user wants pnpm
instead.

## Decision

- **pnpm installs, locks and runs the scripts.** `pnpm-lock.yaml` is the
  lock of record. It was converted from `package-lock.json` with
  `pnpm import`, which kept all 211 resolved versions. `package-lock.json`
  goes away.
- **One pnpm major, from nixpkgs.** The dev shell and the package both use
  `pnpm_12`. The manual recommends pinning a major because pnpm's store
  format changes between majors. `package.json` has no `packageManager`
  field, so pnpm never tries to switch to another version of itself.
- **The package builds with `fetchPnpmDeps` and `pnpmConfigHook`,** on
  `fetcherVersion = 5`. It fetches from `package.json` and
  `pnpm-lock.yaml` alone. After the tests, the install phase reinstalls only
  the production dependencies, offline, because `pnpm prune` needs registry
  metadata.
- **Install scripts still don't run** (`--ignore-scripts`, as D1 had for
  npm), so the macOS `postinstall` never runs under Nix.

## Consequences

- The lock is relocked with pnpm (`pnpm install --lockfile-only`, or
  `pnpm add`), in the same commit as the matching `pnpmDeps` hash in
  `nix/package.nix`. Building with an empty hash makes Nix report the right
  one.
- nixpkgs' pnpm trails pnpm's own releases (12.9.0 against 12.26.0 today),
  just as its Electron does (D2). Moving to a newer pnpm means moving the
  pin, or `pnpm_12` gaining a release.
- pnpm's `node_modules` is symlinked: each package sees only its declared
  dependencies. Anything that relied on npm's flat layout fails to resolve.

## Enforcement

The flake's `package` and `tests` checks build with `pnpmConfigHook`'s
`--frozen-lockfile`, which fails when `pnpm-lock.yaml` doesn't match
`package.json`. `test/gate-wiring.test.js` pins `pnpm test` as the tests
check's command. Nothing in the gate stops someone from adding a
`package-lock.json` again.
