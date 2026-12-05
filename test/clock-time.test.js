'use strict'

// app/clock-time.js: pure clock logic. Expected times come from each zone's
// UTC offset (IANA rules), not from what the code prints today.

const test = require('node:test')
const assert = require('node:assert/strict')
const { formatTime, wallClock, compactName, trayTitle } = require('../app/clock-time')

// 2026-01-15 12:00 UTC: winter. Berlin is UTC+1, New York UTC-5,
// Kolkata UTC+5:30.
const januaryNoonUtc = Date.UTC(2026, 0, 15, 12, 0)
// 2026-07-15 12:00 UTC: summer. Berlin is UTC+2, New York UTC-4.
const julyNoonUtc = Date.UTC(2026, 6, 15, 12, 0)

const at = (hours, minutes) => new Date(2026, 0, 15, hours, minutes).getTime()
const time24 = ts => formatTime(ts, { twentyFourHour: true }).time

const berlin = { name: 'Berlin', full: 'Berlin, DE', timezone: 'Europe/Berlin', tray: 1 }
const newYork = { name: 'New York', full: 'New York, US', timezone: 'America/New_York', tray: 1 }
const tokyo = { name: 'Tokyo', full: 'Tokyo, JP', timezone: 'Asia/Tokyo', tray: 0 }

test('the tests run in UTC', () => {
    assert.equal(new Date(0).getTimezoneOffset(), 0, 'run them with TZ=UTC, as pnpm test does')
})

test('formatTime shows 24-hour time with zero-padded hours and minutes', () => {
    assert.equal(time24(at(7, 5)), '07:05')
    assert.equal(time24(at(0, 0)), '00:00')
    assert.equal(time24(at(23, 59)), '23:59')
})

test('formatTime shows 12-hour time, with midnight as 12 AM and noon as 12 PM', () => {
    const time12 = ts => formatTime(ts, { twentyFourHour: false }).time
    assert.equal(time12(at(0, 0)), '12:00 AM')
    assert.equal(time12(at(9, 5)), '9:05 AM')
    assert.equal(time12(at(12, 0)), '12:00 PM')
    assert.equal(time12(at(13, 30)), '1:30 PM')
})

test('formatTime reads UTC fields when utc is set', () => {
    const ninetyMinutes = 90 * 60 * 1000
    assert.equal(formatTime(ninetyMinutes, { twentyFourHour: true, utc: true }).time, '01:30')
    assert.equal(formatTime(13 * 60 * 60 * 1000 + 5 * 60 * 1000, { utc: true }).time, '1:05 PM')
})

test('formatTime calls 04:00 to 20:59 morning and the rest evening', () => {
    const part = ts => formatTime(ts, { twentyFourHour: true }).morning
    assert.equal(part(at(3, 59)), 'evening')
    assert.equal(part(at(4, 0)), 'morning')
    assert.equal(part(at(20, 59)), 'morning')
    assert.equal(part(at(21, 0)), 'evening')
})

test('wallClock gives the time on the wall in a timezone', () => {
    assert.equal(time24(wallClock('Europe/Berlin', januaryNoonUtc)), '13:00')
    assert.equal(time24(wallClock('America/New_York', januaryNoonUtc)), '07:00')
    assert.equal(time24(wallClock('Asia/Kolkata', januaryNoonUtc)), '17:30')
})

test('wallClock follows daylight saving time', () => {
    assert.equal(time24(wallClock('Europe/Berlin', julyNoonUtc)), '14:00')
    assert.equal(time24(wallClock('America/New_York', julyNoonUtc)), '08:00')
    // The EU moves to summer time on the last Sunday of March at 01:00 UTC:
    // 2026-03-29.
    assert.equal(time24(wallClock('Europe/Berlin', Date.UTC(2026, 2, 29, 0, 59))), '01:59')
    assert.equal(time24(wallClock('Europe/Berlin', Date.UTC(2026, 2, 29, 1, 0))), '03:00')
})

test('compactName shortens one word to its first three letters, upper-cased', () => {
    assert.equal(compactName('Berlin'), 'BER')
    assert.equal(compactName('tokyo'), 'TOK')
})

test('compactName shortens two or three words to their initials', () => {
    assert.equal(compactName('New York'), 'NY')
    assert.equal(compactName('Rio de Janeiro'), 'RDJ')
})

test('compactName shortens four or more words to their first three characters', () => {
    assert.equal(compactName('Los Angeles Metro Area'), 'LOS')
})

test('compactName leaves a name with an emoji as it is', () => {
    assert.equal(compactName('🏠 Home'), '🏠 Home')
})

test('trayTitle lists each tray clock as its name and time, three spaces apart', () => {
    const title = trayTitle({ clocks: [berlin, newYork, tokyo], twentyFourHour: true, now: januaryNoonUtc })
    assert.equal(title, 'Berlin 13:00   New York 07:00')
})

test('trayTitle uses compact names and 12-hour time when asked', () => {
    const title = trayTitle({ clocks: [berlin, newYork], compact: true, twentyFourHour: false, now: januaryNoonUtc })
    assert.equal(title, 'BER 1:00 PM   NY 7:00 AM')
})

test('trayTitle leaves out tray clocks without a timezone', () => {
    const nowhere = { name: 'Nowhere', full: 'Nowhere', tray: 1 }
    const title = trayTitle({ clocks: [nowhere, berlin], twentyFourHour: true, now: januaryNoonUtc })
    assert.equal(title, 'Berlin 13:00')
})

test('trayTitle puts the date first when showDate is set', () => {
    // 2026-01-15 is a Thursday.
    const title = trayTitle({ clocks: [berlin], twentyFourHour: true, showDate: true, now: januaryNoonUtc })
    assert.equal(title, 'Thu 15 Jan   Berlin 13:00')
})

test('trayTitle shows the date alone, after one space, when no clock is in the tray', () => {
    assert.equal(trayTitle({ clocks: [tokyo], showDate: true, now: januaryNoonUtc }), ' Thu 15 Jan')
    assert.equal(trayTitle({ clocks: undefined, now: januaryNoonUtc }), '')
})
