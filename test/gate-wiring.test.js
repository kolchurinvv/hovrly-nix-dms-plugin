'use strict'

// Pins the gate's wiring (ai/11 rule 9), so a refactor can't quietly drop a
// gate: what `just check` runs, the members of the flake's checks, and how
// `npm test` and the tests check run the suite.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')

test('`just check` runs nix flake check and nothing else', () => {
    const recipe = read('justfile').match(/^check:\n((?:[ \t]+.*\n)+)/m)
    assert.ok(recipe, 'the justfile has no check recipe')
    assert.equal(recipe[1].trim(), 'nix flake check -L')
})

test('the flake\'s checks are format, agent-kit, package and tests', () => {
    const block = read('flake.nix').match(/\n      checks = forAllSystems \(pkgs: \{\n([\s\S]*?)\n      \}\);\n/)
    assert.ok(block, 'flake.nix has no checks block in the expected shape')
    const names = [...block[1].matchAll(/^ {8}([a-z][a-z0-9-]*) =/gm)].map(match => match[1]).sort()
    assert.deepEqual(names, ['agent-kit', 'format', 'package', 'tests'])
})

test('the tests check runs npm test', () => {
    const flake = read('flake.nix')
    assert.match(flake, /tests = self\.packages\.\$\{pkgs\.stdenv\.hostPlatform\.system\}\.default\.override \{ withTests = true; \};/)
    const nixPackage = read('nix/package.nix')
    assert.match(nixPackage, /doCheck = withTests;/)
    assert.match(nixPackage, /checkPhase = ''\n\s+runHook preCheck\n\s+HOME=\$TMPDIR ELECTRON=\$\{lib\.getExe electron\} npm test\n\s+runHook postCheck\n/)
})

test('npm test measures coverage, enforces the floors and runs every test file', () => {
    const script = JSON.parse(read('package.json')).scripts.test
    assert.equal(script, "TZ=UTC node --test --experimental-test-coverage --test-coverage-include='app/**' "
        + '--test-reporter=spec --test-reporter-destination=stdout '
        + '--test-reporter=./test/support/floors.mjs --test-reporter-destination=stdout '
        + "'test/*.test.js'")
})

test('no gate step is allowed to fail quietly', () => {
    for (const file of ['justfile', 'flake.nix', 'nix/package.nix', 'package.json']) {
        const source = read(file)
        assert.ok(!/\|\|\s*true/.test(source), `${file} has "|| true"`)
        assert.ok(!/continue-on-error/.test(source), `${file} has continue-on-error`)
    }
})
