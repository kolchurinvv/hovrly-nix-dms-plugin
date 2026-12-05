'use strict'

// The ratchets around coverage (ai/11): every app module either has a
// coverage floor or is on the frozen list of untested modules, and that list
// only shrinks.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const floors = JSON.parse(fs.readFileSync(path.join(__dirname, 'floors.json'), 'utf8'))
const untested = JSON.parse(fs.readFileSync(path.join(__dirname, 'untested-modules.json'), 'utf8')).modules

// Every .js file under app/, at any depth, as a path from the repository root.
function appModules(dir = path.join(root, 'app')) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) return appModules(full)
        return entry.name.endsWith('.js') ? [path.relative(root, full)] : []
    }).sort()
}

const modules = appModules()
const floored = Object.keys(floors.areas)

test('the ratchets see the app modules', () => {
    assert.ok(modules.length >= 10, `found only ${modules.length} modules under app/; did it move?`)
})

test('every floored area is an app module', () => {
    assert.deepEqual(floored.filter(file => !modules.includes(file)), [], 'floors.json has floors for files that no longer exist')
})

test('every app module has a coverage floor or is on the untested list', () => {
    const neither = modules.filter(file => !floored.includes(file) && !untested.includes(file))
    assert.deepEqual(neither, [], 'new modules need tests and a floor in test/floors.json')
})

test('the untested list only holds modules that exist and have no floor', () => {
    assert.deepEqual(untested.filter(file => !modules.includes(file)), [], 'remove deleted modules from test/untested-modules.json')
    assert.deepEqual(untested.filter(file => floored.includes(file)), [], 'a module with a floor leaves test/untested-modules.json')
    assert.deepEqual(untested, [...new Set(untested)].sort(), 'keep test/untested-modules.json sorted, each module once')
})
