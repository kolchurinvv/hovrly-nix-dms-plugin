'use strict'

// Electron entry point for the store tests (see electron-store.js). Runs the
// operations given as JSON against app/clock-store.js, with Electron's
// userData pointed at the directory given, writes their results to
// results.json there, and exits.
//
// When the test runner collects coverage (NODE_V8_COVERAGE is set), this
// process writes its own V8 coverage there too: Electron doesn't, and the
// runner merges whatever coverage files it finds.

const { app } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const inspector = require('node:inspector')

const [dir, opsJson] = process.argv.slice(-2)
app.setPath('userData', dir)

const session = new inspector.Session()
session.connect()
const post = (method, params = {}) => new Promise((resolve, reject) =>
    session.post(method, params, (error, result) => error ? reject(error) : resolve(result)))

async function main() {
    const coverageDir = process.env.NODE_V8_COVERAGE
    if (coverageDir) {
        await post('Profiler.enable')
        await post('Profiler.startPreciseCoverage', { callCount: true, detailed: true })
    }

    const store = require('../../app/clock-store.js')
    const results = JSON.parse(opsJson).map(([name, ...args]) => {
        if (typeof store[name] !== 'function') throw new Error(`app/clock-store.js has no function ${name}`)
        const result = store[name](...args)
        return result === undefined ? null : result
    })
    fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(results))

    if (coverageDir) {
        const { result } = await post('Profiler.takePreciseCoverage')
        fs.writeFileSync(path.join(coverageDir, `coverage-${process.pid}-${Date.now()}-0.json`), JSON.stringify({ result }))
    }
}

app.whenReady()
    .then(main)
    .then(() => app.exit(0), error => {
        console.error(error)
        app.exit(1)
    })
