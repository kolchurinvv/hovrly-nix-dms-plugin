// A `node --test` reporter that enforces test/floors.json (ai/11): the
// minimum number of tests that ran, and the line, branch and function
// coverage floors for all files and for each area. It fails the run,
// setting exit code 1, when:
// - a floor is missed, or too few tests ran;
// - a test is skipped or marked todo (ai/10 rule 2: that lowers the gate);
// - no coverage report arrives, or an area's file is missing from it;
// - code under app/ switches coverage off with a `node:coverage` comment
//   (ai/11 rule 3: shrinking what is measured lowers the floors);
// - floors.json holds a key it doesn't know, at any level.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const config = JSON.parse(fs.readFileSync(path.join(root, 'test', 'floors.json'), 'utf8'))

const measures = { lines: 'coveredLinePercent', branches: 'coveredBranchPercent', functions: 'coveredFunctionPercent' }
const topKeys = new Set(['_comment', 'minTests', 'global', 'areas'])
const floorKeys = new Set([...Object.keys(measures), 'measured', 'set'])

function appFiles(dir = path.join(root, 'app')) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) return appFiles(full)
        return /\.(c|m)?js$/.test(entry.name) ? [full] : []
    })
}

export default async function* floors(source) {
    let summary = null
    let ran = 0
    const skipped = []
    for await (const event of source) {
        if ((event.type === 'test:pass' || event.type === 'test:fail') && event.data.details?.type !== 'suite') {
            if (event.data.skip || event.data.todo) skipped.push(event.data.name)
            else ran++
        }
        if (event.type === 'test:coverage') summary = event.data.summary
    }

    const problems = []
    const check = (name, got, floor) => {
        if (!floor || typeof floor !== 'object') {
            problems.push(`${name}: floors.json has no floors for it`)
            return
        }
        for (const key of Object.keys(floor)) {
            if (!floorKeys.has(key)) problems.push(`${name}: floors.json has an unknown key "${key}"`)
        }
        for (const [measure, field] of Object.entries(measures)) {
            if (typeof floor[measure] !== 'number') {
                problems.push(`${name}: floors.json has no ${measure} floor`)
            } else if (typeof got[field] !== 'number') {
                problems.push(`${name}: the coverage report has no ${measure} figure`)
            } else if (got[field] < floor[measure]) {
                problems.push(`${name}: ${measure} coverage ${got[field].toFixed(2)}% is under its floor of ${floor[measure]}%`)
            }
        }
    }

    for (const key of Object.keys(config)) {
        if (!topKeys.has(key)) problems.push(`floors.json has an unknown top-level key "${key}"`)
    }
    if (!config.areas || typeof config.areas !== 'object' || Object.keys(config.areas).length === 0) {
        problems.push('floors.json has no areas: every area with logic needs a floor (ai/11 rule 1)')
    }

    if (!Number.isInteger(config.minTests) || config.minTests < 1) {
        problems.push('floors.json: minTests must be a whole number of at least 1')
    } else if (ran < config.minTests) {
        problems.push(`${ran} tests ran, under the minimum of ${config.minTests}. A moved directory or a broken glob looks like this.`)
    }
    for (const name of skipped) problems.push(`skipped or todo: '${name}'. Skipping a test lowers the gate (ai/10 rule 2)`)

    for (const file of appFiles()) {
        fs.readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
            if (line.includes('node:coverage')) {
                problems.push(`${path.relative(root, file)}:${index + 1}: a node:coverage comment shrinks what is measured (ai/11 rule 3)`)
            }
        })
    }

    if (!summary) {
        problems.push('no coverage report arrived: run with --experimental-test-coverage, as `pnpm test` does')
    } else {
        check('all files', summary.totals, config.global)
        for (const [file, floor] of Object.entries(config.areas || {})) {
            const entry = summary.files.find(f => path.relative(root, f.path) === file)
            if (entry) check(file, entry, floor)
            else problems.push(`${file}: not in the coverage report, so nothing measured it`)
        }
    }

    if (problems.length) {
        process.exitCode = 1
        yield `\nfloors: FAILED (test/floors.json)\n${problems.map(problem => `  ${problem}\n`).join('')}`
    } else {
        yield `\nfloors: ${ran} tests ran, and every coverage floor in test/floors.json holds\n`
    }
}
