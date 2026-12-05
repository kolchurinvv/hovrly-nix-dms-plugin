module.exports = { init, formatTime, getTzTime, isCompactView, isTwentyFourHour, isCollapsed, isDate }

// Wires the clocks to the window and the tray: the IPC handlers, the
// once-a-minute tick, and the tray's title. The logic lives in clock-time.js
// (pure) and clock-store.js (persistence).

const path = require('path')
const electron = require('electron')
const app = electron.app
const config = require('./config')
const tray = require('./tray')
const ipc = electron.ipcMain
const window = require('./window')
const notice = require('./notice')
const clockTime = require('./clock-time')
const store = require('./clock-store')

var clock = null

function init() {
    console.log('clock init')

    store.ensureDefaults()

    ipc.on('compact', () => {
        store.toggle('compact')
        update()
    })

    ipc.on('twentyfourhour', () => {
        store.toggle('twentyfourhour')
        update()
    })

    ipc.on('collapse', () => {
        store.toggle('collapse')
        update()
    })

    ipc.on('date', () => {
        store.toggle('date')
        update()
    })

    ipc.on('clocks-get', () => {
        let clocks = store.clocks()
        let win = window.getWin()
        for (let i in clocks) {
            win.webContents.send('add-clock', clocks[i])
        }

        update()
        runClock()
    })

    ipc.on('clocks-sort', (e, sortTo) => {
        store.sortClocks(sortTo)
        update()
    })

    ipc.on('clock-add', (e, city) => {
        if (store.addClock(city)) {
            let win = window.getWin()
            win.webContents.send('add-clock', city)
        }
    })

    ipc.on('clock-rename', (e, oldName, newName) => {
        store.renameClock(oldName, newName)
        update()
    })

    ipc.on('clock-remove', (e, cityName) => {
        store.removeClock(cityName)
        update()
    })

    ipc.on('clock-toggle', (e, cityName) => {
        store.toggleTray(cityName)
        update()
    })
}

function isTwentyFourHour() {
    return store.get('twentyfourhour')
}

function isCompactView() {
    return store.get('compact')
}

function isCollapsed() {
    return store.get('collapse')
}

function isDate() {
    return store.get('date')
}

function runClock() {
    var now = new Date()
    var tick = (60 - now.getSeconds()) * 1000 - now.getMilliseconds()
    setTimeout(function() {
        update()
        runClock()
    }, tick)
}

function update() {
    tray.setTitle(clockTime.trayTitle({
        clocks: store.clocks(),
        compact: isCompactView() == 'on',
        twentyFourHour: isTwentyFourHour() != 'off',
        showDate: isDate() == 'on',
        now: Date.now(),
    }))
    tray.update()
}

function getTzTime(tz, offset) {
    return formatTime(clockTime.wallClock(tz, Date.now()) + (offset ? offset : 0))
}

function formatTime(ts, local) {
    return clockTime.formatTime(ts, { twentyFourHour: isTwentyFourHour() != 'off', utc: local })
}
