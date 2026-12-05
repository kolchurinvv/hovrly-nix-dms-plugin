'use strict'

// The tests use the real thing (ai/10 rule 3): real Electron, real
// electron-settings, real files. There are no fakes, so nothing under test/
// may build one. This matches what any fake has to do: mock a module or a
// function, or reach into Node's module loader. It doesn't match helper
// names. If a test ever needs a fake for misbehavior the real dependency
// can't produce, the fake goes in test/fakes/, which exports nothing, and
// this guard learns about that directory in the same change.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')

// Written in pieces so that this file doesn't match itself.
const faking = [
    ['mock', 'module('],
    ['mock', 'method('],
    ['mock', 'fn('],
    ['mock', 'getter('],
    ['mock', 'setter('],
    ['mock', 'timers'],
    ['require', 'cache'],
    ['Module', '_load'],
    ['Module', '_resolveFilename'],
    ['jest', 'mock('],
].map(parts => parts.join('.'))
const libraries = [['proxy', 'quire'], ['si', 'non'], ['test', 'double']].map(parts => parts.join(''))

function testFiles(dir = 'test') {
    return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry => {
        const file = path.join(dir, entry.name)
        if (entry.isDirectory()) return testFiles(file)
        return /\.(c|m)?js$/.test(entry.name) ? [file] : []
    })
}

test('no test fakes a module, a function or the module loader', () => {
    const files = testFiles()
    assert.ok(files.length >= 8, `found only ${files.length} files under test/; did it move?`)
    assert.ok(!fs.existsSync(path.join(root, 'test', 'fakes')), 'test/fakes/ exists: teach this guard about it first')

    const found = []
    for (const file of files) {
        fs.readFileSync(path.join(root, file), 'utf8').split('\n').forEach((line, index) => {
            for (const pattern of [...faking, ...libraries]) {
                if (line.includes(pattern)) found.push(`${file}:${index + 1}: ${pattern}`)
            }
        })
    }
    assert.deepEqual(found, [], 'tests run against the real thing (ai/10 rule 3)')
})
