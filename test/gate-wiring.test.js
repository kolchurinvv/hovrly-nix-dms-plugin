'use strict'

// Pins the gate's wiring (ai/11 rule 9), so a refactor can't quietly drop a
// gate: what `just check` runs, the members of the flake's checks, and how
// `pnpm test` and the tests check run the suite.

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

test('the tests check runs pnpm test', () => {
    const flake = read('flake.nix')
    assert.match(flake, /tests = self\.packages\.\$\{pkgs\.stdenv\.hostPlatform\.system\}\.default\.override \{ withTests = true; \};/)
    const nixPackage = read('nix/package.nix')
    assert.match(nixPackage, /doCheck = withTests;/)
    assert.match(nixPackage, /checkPhase = ''\n\s+runHook preCheck\n\s+HOME=\$TMPDIR ELECTRON=\$\{lib\.getExe electron\} pnpm test\n\s+runHook postCheck\n/)
})

test('pnpm test measures coverage, enforces the floors and runs every test file', () => {
    const script = JSON.parse(read('package.json')).scripts.test
    assert.equal(script, "TZ=UTC node --test --experimental-test-coverage --test-coverage-include='app/**' "
        + '--test-reporter=spec --test-reporter-destination=stdout '
        + '--test-reporter=./test/support/floors.mjs --test-reporter-destination=stdout '
        + "'test/*.test.js'")
})

test('CI runs the gate on pull requests into master, and nowhere else', () => {
    assert.deepEqual(fs.readdirSync(path.join(root, '.github', 'workflows')), ['gate.yml'])
    const workflow = read('.github/workflows/gate.yml')
    assert.match(workflow, /^on:\n {2}pull_request:\n {4}branches: \[master\]\n\n/m, 'the trigger is pull requests into master')
    assert.doesNotMatch(workflow, /^ {2}(push|schedule|workflow_dispatch|workflow_run|merge_group):/m, 'only pull requests trigger it')
    assert.match(workflow, /^jobs:\n {2}gate:\n {4}name: gate\n/m, 'one job, named gate')
    assert.doesNotMatch(workflow, /^\s*(- )?if:/m, 'no if: anywhere: a skipped job or step concludes success with no gate run')
    assert.deepEqual([...workflow.matchAll(/^ +(?:- )?run: (.*)$/gm)].map(match => match[1]), ['nix flake check -L'])
    const actions = [...workflow.matchAll(/uses: ([^@\s]+)@(\S+)/g)]
    assert.ok(actions.length >= 2, 'the job checks out the code and installs Nix')
    for (const [, action, ref] of actions) assert.match(ref, /^[0-9a-f]{40}$/, `${action} is pinned to a commit`)
})

test('master\'s ruleset requires an up-to-date gate and squash merges, and lets nobody bypass it', () => {
    assert.deepEqual(fs.readdirSync(path.join(root, '.github', 'rulesets')), ['master.json'])
    const ruleset = JSON.parse(read('.github/rulesets/master.json'))
    assert.equal(ruleset.target, 'branch')
    assert.equal(ruleset.enforcement, 'active')
    assert.deepEqual(ruleset.conditions, { ref_name: { include: ['refs/heads/master'], exclude: [] } })
    assert.deepEqual(ruleset.bypass_actors, [], 'nobody bypasses it: the user\'s ruling of 2026-12-05')

    const rules = Object.fromEntries(ruleset.rules.map(rule => [rule.type, rule.parameters || {}]))
    assert.deepEqual(Object.keys(rules).sort(), ['deletion', 'non_fast_forward', 'pull_request', 'required_status_checks'])
    assert.deepEqual(rules.pull_request.allowed_merge_methods, ['squash'])

    // Strict: a pull request merges only while it contains master, so the
    // squash commit is the tree `gate` checked and master needs no run of its own.
    const checks = rules.required_status_checks
    assert.equal(checks.strict_required_status_checks_policy, true)
    const job = read('.github/workflows/gate.yml').match(/^jobs:\n {2}gate:\n {4}name: (\S+)\n/m)[1]
    assert.deepEqual(checks.required_status_checks, [{ context: job, integration_id: 15368 }], 'the required check is the gate job, run by GitHub Actions')
})

test('no gate step is allowed to fail quietly', () => {
    for (const file of ['justfile', 'flake.nix', 'nix/package.nix', 'package.json', '.github/workflows/gate.yml']) {
        const source = read(file)
        assert.ok(!/\|\|\s*true/.test(source), `${file} has "|| true"`)
        assert.ok(!/continue-on-error/.test(source), `${file} has continue-on-error`)
    }
})
