'use strict'

// package.json declares the Electron the app runs on. Under D1 that is
// nixpkgs' Electron, the one ELECTRON names in the dev shell and in the Nix
// check. The dev shell points the electron npm package at it too, so the
// version package.json names is never the binary that runs, and nothing else
// notices when the two drift apart, as they had when package.json still said
// 13.1.0 and the app ran on 45. Moving the nixpkgs pin to a new Electron
// fails here until package.json and its lock follow.

const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'))

test('package.json declares exactly the Electron the app runs on', () => {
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
    assert.match(running, /^\d+\.\d+\.\d+$/, `ELECTRON printed ${JSON.stringify(running)}, not a version`)

    const declared = manifest.devDependencies && manifest.devDependencies.electron
    assert.equal(declared, running,
        `package.json declares electron ${declared}, but ELECTRON runs ${running}: set devDependencies.electron to ${running} and relock`)
})
