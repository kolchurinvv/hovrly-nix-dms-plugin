'use strict'

// Runs app/clock-store.js in a real Electron main process against a real
// settings.json, so tests can read back what was stored (ai/10 rule 1).
// Nothing here stands in for Electron or for the store.

const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const entry = path.join(__dirname, 'store-op.js')
const chromiumNoise = /ERROR:|dbus|ANGLE|EGL|gl_display|viz_main/

// A new userData directory, holding a settings.json with `stored` if given.
function newStore(stored) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hovrly-store-'))
    if (stored !== undefined) {
        fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify(stored))
    }
    return dir
}

// What settings.json in dir holds, read from disk.
function readStore(dir) {
    return JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'))
}

// Runs each [name, ...args] of ops, in order, in one Electron process, and
// returns their results.
function run(dir, ops) {
    const electron = process.env.ELECTRON
    if (!electron) {
        throw new Error('ELECTRON is not set: the store tests need a real Electron binary. '
            + 'The dev shell and the Nix check set it.')
    }

    const results = path.join(dir, 'results.json')
    fs.rmSync(results, { force: true })
    try {
        execFileSync(electron, ['--no-sandbox', '--ozone-platform=headless', '--disable-gpu', entry, dir, JSON.stringify(ops)], {
            stdio: ['ignore', 'ignore', 'pipe'],
            timeout: 60000,
        })
    } catch (error) {
        const stderr = error.stderr ? error.stderr.toString().split('\n').filter(line => !chromiumNoise.test(line)).join('\n') : ''
        throw new Error(`Electron failed running ${JSON.stringify(ops)}: ${stderr || error.message}`)
    }
    return JSON.parse(fs.readFileSync(results, 'utf8'))
}

module.exports = { newStore, readStore, run }
