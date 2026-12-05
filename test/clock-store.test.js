'use strict'

// app/clock-store.js: persistence. Each test runs the store in real
// Electron against a real settings.json, then reads the file back from disk
// and asserts on what was stored (ai/10 rule 1).

const test = require('node:test')
const assert = require('node:assert/strict')
const { newStore, readStore, run } = require('./support/electron-store')

const berlin = { name: 'Berlin', full: 'Berlin, DE', timezone: 'Europe/Berlin', tray: 1 }
const newYork = { name: 'New York', full: 'New York, US', timezone: 'America/New_York', tray: 1 }
const tokyo = { name: 'Tokyo', full: 'Tokyo, JP', timezone: 'Asia/Tokyo', tray: 0 }

test('ensureDefaults stores the default clocks and options in an empty store', () => {
    const dir = newStore()
    run(dir, [['ensureDefaults']])
    assert.deepEqual(readStore(dir), {
        clocks: [berlin, newYork],
        twentyfourhour: 'on',
        compact: 'off',
        collapse: 'off',
        date: 'off',
    })
})

test('ensureDefaults keeps the clocks and options already stored', () => {
    const stored = { clocks: [tokyo], twentyfourhour: 'off', compact: 'on', collapse: 'on', date: 'on' }
    const dir = newStore(stored)
    run(dir, [['ensureDefaults']])
    assert.deepEqual(readStore(dir), stored)
})

test('ensureDefaults restores the default clocks when the first stored clock has no timezone', () => {
    const dir = newStore({ clocks: [{ name: 'Nowhere', full: 'Nowhere' }], compact: 'on' })
    run(dir, [['ensureDefaults']])
    const stored = readStore(dir)
    assert.deepEqual(stored.clocks, [berlin, newYork])
    assert.equal(stored.compact, 'on')
})

test('get and clocks read what settings.json holds', () => {
    const dir = newStore({ clocks: [tokyo], compact: 'on' })
    assert.deepEqual(run(dir, [['get', 'compact'], ['clocks']]), ['on', [tokyo]])
})

test('toggle flips a stored option between on and off', () => {
    const dir = newStore({ compact: 'off', date: 'on' })
    run(dir, [['toggle', 'compact']])
    assert.equal(readStore(dir).compact, 'on')
    run(dir, [['toggle', 'compact'], ['toggle', 'date']])
    assert.deepEqual(readStore(dir), { compact: 'off', date: 'off' })
})

test('toggle treats a compact that isn\'t on as off, and other options that aren\'t off as on', () => {
    // As in the original handlers in app/clock.js: compact tested for 'on',
    // the others for 'off'.
    const dir = newStore({ compact: true, date: true })
    run(dir, [['toggle', 'compact'], ['toggle', 'date'], ['toggle', 'collapse']])
    assert.deepEqual(readStore(dir), { compact: 'on', date: 'off', collapse: 'off' })
})

test('addClock stores a new clock after the others', () => {
    const dir = newStore({ clocks: [berlin] })
    assert.deepEqual(run(dir, [['addClock', tokyo]]), [true])
    assert.deepEqual(readStore(dir).clocks, [berlin, tokyo])
})

test('addClock refuses a clock whose full name is stored already, ignoring surrounding spaces', () => {
    const dir = newStore({ clocks: [berlin] })
    const again = { ...berlin, name: 'Berlin again', full: '  Berlin, DE ' }
    assert.deepEqual(run(dir, [['addClock', again], ['addClock', null]]), [false, false])
    assert.deepEqual(readStore(dir).clocks, [berlin])
})

test('renameClock stores the new name as both the name and the full name', () => {
    const dir = newStore({ clocks: [berlin, newYork] })
    run(dir, [['renameClock', 'New York, US', 'NYC']])
    assert.deepEqual(readStore(dir).clocks, [berlin, { ...newYork, name: 'NYC', full: 'NYC' }])
})

test('removeClock deletes the matching clock and keeps the rest', () => {
    const dir = newStore({ clocks: [berlin, newYork, tokyo] })
    run(dir, [['removeClock', ' New York, US ']])
    assert.deepEqual(readStore(dir).clocks, [berlin, tokyo])
})

test('toggleTray flips whether a clock shows in the tray', () => {
    const dir = newStore({ clocks: [berlin, tokyo] })
    run(dir, [['toggleTray', 'Tokyo, JP']])
    assert.deepEqual(readStore(dir).clocks.map(clock => clock.tray), [1, true])
    run(dir, [['toggleTray', 'Tokyo, JP'], ['toggleTray', 'Berlin, DE']])
    assert.deepEqual(readStore(dir).clocks.map(clock => clock.tray), [false, false])
})

test('sortClocks stores the clocks in the order given by full name', () => {
    const dir = newStore({ clocks: [berlin, newYork, tokyo] })
    run(dir, [['sortClocks', ['Tokyo, JP', 'Berlin, DE', 'New York, US']]])
    assert.deepEqual(readStore(dir).clocks, [tokyo, berlin, newYork])
})
