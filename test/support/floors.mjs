// A `node --test` reporter that enforces test/floors.json (ai/11): the
// minimum number of tests, and the line, branch and function coverage floors
// for all files and for each area. It fails the run, setting exit code 1,
// when a floor is missed, when no coverage report arrives, when an area's
// file is missing from the report, or when floors.json holds a key it
// doesn't know.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const config = JSON.parse(fs.readFileSync(path.join(root, 'test', 'floors.json'), 'utf8'))

const measures = { lines: 'coveredLinePercent', branches: 'coveredBranchPercent', functions: 'coveredFunctionPercent' }
const knownKeys = new Set([...Object.keys(measures), 'measured', 'set'])

export default async function* floors(source) {
    let summary = null
    let tests = 0
    for await (const event of source) {
        if ((event.type === 'test:pass' || event.type === 'test:fail') && event.data.details?.type !== 'suite') tests++
        if (event.type === 'test:coverage') summary = event.data.summary
    }

    const problems = []
    const check = (name, got, floor) => {
        for (const key of Object.keys(floor)) {
            if (!knownKeys.has(key)) problems.push(`${name}: floors.json has an unknown key "${key}"`)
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

    if (!Number.isInteger(config.minTests) || config.minTests < 1) {
        problems.push('floors.json: minTests must be a whole number of at least 1')
    } else if (tests < config.minTests) {
        problems.push(`${tests} tests ran, under the minimum of ${config.minTests}. A moved directory or a broken glob looks like this.`)
    }

    if (!summary) {
        problems.push('no coverage report arrived: run with --experimental-test-coverage, as `npm test` does')
    } else {
        check('all files', summary.totals, config.global || {})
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
        yield `\nfloors: ${tests} tests, and every coverage floor in test/floors.json holds\n`
    }
}
