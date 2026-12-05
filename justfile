# Everyday commands. Run them in the dev shell (`nix develop`), which has
# just, pnpm, electron, tack and gh; `check`, `fmt` and `build` only need nix.

# List the recipes.
default:
    @just --list

# The gate: Nix formatting, the agent kit, the package build, and the tests.
check:
    nix flake check -L

# Run the tests with their coverage floors, from source (after `just install`).
test:
    pnpm test

# Format the Nix files.
fmt:
    nix fmt

# Build the app's Nix package into ./result.
build:
    nix build -L

# Install the dependencies from pnpm-lock.yaml, skipping install scripts.
install:
    pnpm install --frozen-lockfile --ignore-scripts

# Run the app from source on the dev shell's Electron. Until issue #2 lands,
# it connects to upstream's servers on startup (db.hovrly.com, app.hovrly.com).
start:
    DEV=true electron .

# Move pins (all of them, or those named) and rewrite .tack/pins.lock.json.
update *PINS:
    tack update {{ PINS }}

# Show how far the pins have drifted upstream, without writing the lock.
look:
    tack look

# Apply .github/rulesets/master.json on GitHub: update the ruleset named
# master, or create it. Needs a token that administers the repository.
ruleset:
    #!/usr/bin/env bash
    set -euo pipefail
    repo=kolchurinvv/hovrly-nix-dms-plugin
    id=$(gh api "repos/$repo/rulesets" --jq '.[] | select(.name == "master") | .id')
    if [ -n "$id" ]; then
        gh api -X PUT "repos/$repo/rulesets/$id" --input .github/rulesets/master.json --jq '"updated ruleset \(.id)"'
    else
        gh api -X POST "repos/$repo/rulesets" --input .github/rulesets/master.json --jq '"created ruleset \(.id)"'
    fi
