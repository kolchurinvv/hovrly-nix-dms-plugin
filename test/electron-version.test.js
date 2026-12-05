'use strict'

// package.json declares npm's latest Electron, while the app runs on
// nixpkgs' Electron, which can trail it by a few patch releases (D2): the one
// ELECTRON names in the dev shell and in the Nix check. The dev shell points
// the electron npm package at that binary too, so nothing else notices when
// the two drift apart. They had: package.json once said 13.1.0 while the app
// ran on 45. The major sets Electron's API, so the two must share it. Moving
// the nixpkgs pin to a new major fails here until package.json and its lock
// follow.

const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'))
const exactVersion = /^(\d+)\.\d+\.\d+$/

test('package.json declares an exact Electron on the major the app runs on', () => {
    const electron = process.env.ELECTRON
    assert.ok(electron, 'ELECTRON is not set: this test needs the real Electron binary. The dev shell and the Nix check set it.')

    // Run as plain Node, which starts no browser process. The test runner's
    // coverage directory stays out of it: this run executes no app code.
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
    delete env.NODE_V8_COVERAGE
    const running = execFileSync(electron, ['-p', 'process.versions.electron'], {
        env,
        encoding: 'utf8',
        timeout: 60000,
    }).trim()
    const runningMatch = running.match(exactVersion)
    assert.ok(runningMatch, `ELECTRON printed ${JSON.stringify(running)}, not a version`)

    const declared = manifest.devDependencies && manifest.devDependencies.electron
    const declaredMatch = typeof declared === 'string' && declared.match(exactVersion)
    assert.ok(declaredMatch, `package.json declares electron ${JSON.stringify(declared)}: pin an exact version, npm's latest on major ${runningMatch[1]}`)

    assert.equal(declaredMatch[1], runningMatch[1],
        `package.json declares electron ${declared}, but ELECTRON runs ${running}: declare npm's latest ${runningMatch[1]}.x and relock`)
})
