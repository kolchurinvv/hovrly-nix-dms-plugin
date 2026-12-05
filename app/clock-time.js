module.exports = { formatTime, wallClock, compactName, trayTitle }

// Pure clock logic: no Electron, no settings. Callers pass in the options
// the user chose.

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// The time of day in ts, as the clocks show it: its local fields, or its UTC
// fields when utc is set. `morning` is from 04:00 up to 21:00.
function formatTime(ts, { twentyFourHour, utc } = {}) {
    let date = new Date(ts)
    let hours = utc ? date.getUTCHours() : date.getHours()
    let minutes = utc ? date.getUTCMinutes() : date.getMinutes()
    let ampm = hours >= 12 ? 'PM' : 'AM'
    let morning = hours >= 4 && hours < 21 ? 'morning' : 'evening'

    minutes = minutes < 10 ? '0'+minutes : minutes

    if(!twentyFourHour) {
        hours = hours % 12
        hours = hours ? hours : 12

        return {
            time: `${hours}:${minutes} ${ampm}`,
            morning: morning
        }
    }
    else {
        if(hours < 10) hours = '0'+hours

        return {
            time: `${hours}:${minutes}`,
            morning: morning
        }
    }
}

// A timestamp whose local fields read as the wall-clock time in timezone at
// the instant now.
function wallClock(timezone, now) {
    let tzDate = new Date(now).toLocaleString('en-US', {timeZone: timezone})
    return new Date(tzDate).getTime()
}

// The short form of a clock's name for the compact tray: initials for two or
// three words, otherwise the first three characters. Names with an emoji
// stay as they are.
function compactName(name) {
    let isEmoji = /\p{Emoji}/ug.test(name)
    let isEmojiExtended = /\p{Extended_Pictographic}/ug.test(name)

    if(isEmoji || isEmojiExtended) return name

    let spaces = (name.split(' ').length - 1)

    if(spaces == 1 || spaces == 2) {
        return name
            .match(/[\p{Alpha}\p{Nd}]+/gu)
            .reduce((previous, next) => previous + ((+next === 0 || parseInt(next)) ? parseInt(next): next[0] || ''), '')
            .toUpperCase()
    }

    return name.substring(0, 3).toUpperCase()
}

// The tray's title at the instant now: the date when showDate is set, then
// each clock marked for the tray as its name and time, three spaces apart.
// Tray clocks without a timezone are left out.
function trayTitle({ clocks, compact, twentyFourHour, showDate, now }) {
    let today = new Date(now)
    let date = showDate ? `${days[today.getDay()]} ${today.getDate()} ${months[today.getMonth()]}` : null
    let inTray = (clocks || []).filter(clock => clock.tray)
    let isVisibleClock = inTray.length > 0
    let title = inTray
        .filter(clock => clock.timezone)
        .map(clock => (compact ? compactName(clock.name) : clock.name) + ' '
            + formatTime(wallClock(clock.timezone, now), { twentyFourHour }).time)

    return (
        showDate
            ?
                (!isVisibleClock ? ' ' : '')
                + date
                + (isVisibleClock ? '   ' : '')
            :
                ''
    )
    + title.join('   ')
}
