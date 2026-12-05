module.exports = { ensureDefaults, get, toggle, clocks, addClock, renameClock, removeClock, toggleTray, sortClocks }

// The clocks and the on/off options, persisted through electron-settings in
// settings.json under Electron's userData directory. Every change is written
// before the function returns.

const settings = require('electron-settings')

// Fills in whatever is missing: the two default clocks when the first stored
// clock has no timezone, and each option at its default.
function ensureDefaults() {
    if(!settings.hasSync('clocks[0].timezone')) {
        resetClocks()
    }

    if(!settings.hasSync('twentyfourhour')) {
        settings.setSync('twentyfourhour', 'on')
    }

    if(!settings.hasSync('compact')) {
        settings.setSync('compact', 'off')
    }

    if(!settings.hasSync('collapse')) {
        settings.setSync('collapse', 'off')
    }

    if(!settings.hasSync('date')) {
        settings.setSync('date', 'off')
    }
}

function resetClocks() {
    settings.setSync('clocks', [
        { name: 'Berlin', full: 'Berlin, DE', timezone: 'Europe/Berlin', tray: 1 },
        { name: 'New York', full: 'New York, US', timezone: 'America/New_York', tray: 1 },
    ])
}

function get(key) {
    return settings.getSync(key)
}

// Flips an on/off option, as the app always has: compact counts anything
// but 'on' as off, and the other options count anything but 'off' as on.
function toggle(key) {
    let value = settings.getSync(key)
    let isOn = key == 'compact' ? value == 'on' : value != 'off'
    settings.setSync(key, isOn ? 'off' : 'on')
}

function clocks() {
    return settings.getSync('clocks')
}

// Appends city unless a clock with the same full name (ignoring surrounding
// spaces) is stored already. Returns whether it was added.
function addClock(city) {
    if (!city) return false

    let clocks = settings.getSync('clocks')
    let issetClock = false

    clocks.forEach(clock => {
        if (clock.full.trim() == city.full.trim()) {
            issetClock = true
        }
    })

    if (issetClock) return false

    clocks.push(city)
    settings.setSync('clocks', clocks)
    return true
}

function renameClock(oldName, newName) {
    let clocks = settings.getSync('clocks')
    clocks.forEach((clock, index) => {
        if (clock.full.trim() == oldName.trim()) {
            clocks[index].name = newName
            clocks[index].full = newName
        }
    })

    settings.setSync('clocks', clocks)
}

function removeClock(cityName) {
    let clocks = settings.getSync('clocks')
    clocks.forEach((clock, index) => {
        if (clock.full.trim() == cityName.trim()) {
            clocks.splice(index, 1)
        }
    })

    settings.setSync('clocks', clocks)
}

// Flips whether the clock shows in the tray.
function toggleTray(cityName) {
    let clocks = settings.getSync('clocks')
    clocks.forEach((clock, index) => {
        if (clock.full.trim() == cityName.trim()) {
            clocks[index].tray = clock.tray ? false : true
        }
    })

    settings.setSync('clocks', clocks)
}

// Stores the clocks in the order of the full names in sortTo.
function sortClocks(sortTo) {
    let clocks = settings.getSync('clocks')
    let newClocks = []

    sortTo.forEach(to => {
        clocks.forEach(from => {
            if(from.full.trim() == to.trim()) {
                newClocks.push(from)
            }
        })
    })

    settings.setSync('clocks', newClocks)
}
