// Studio time - dates and times on the calendar, always in Santa Cruz time
// src\lib\calendar\time.ts
//
// The database stores every time in UTC. Everyone sees studio time (Pacific), labelled, so a
// lesson at 4:30 PM is 4:30 PM whatever computer you're on. Converting studio dates and times
// into UTC happens in the database ("at time zone"), which gets daylight saving right.
//
// "Date keys" are studio-time dates written YYYY-MM-DD. Safe in the browser and on the server.

export const STUDIO_TZ = "America/Los_Angeles"
export const STUDIO_TZ_LABEL = "Pacific time"

const keyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TZ, year: "numeric", month: "2-digit", day: "2-digit" })
const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: STUDIO_TZ, hour: "numeric", minute: "2-digit" })
const hhmmFormat = new Intl.DateTimeFormat("en-GB", { timeZone: STUDIO_TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

// The studio-time date of a moment: "2027-01-04"
export const dateKey = (when: Date) => keyFormat.format(when)

export const todayKey = () => dateKey(new Date())

// "4:30 PM"
export const formatTime = (when: Date) => timeFormat.format(when)

// "16:30", for time inputs
export const formatHHMM = (when: Date) => hhmmFormat.format(when)

// A date key as a plain calendar date, for adding days and naming weekdays (noon UTC avoids
// any edge-of-day surprises)
const keyToUtcNoon = (key: string) => new Date(`${key}T12:00:00Z`)
const utcNoonToKey = (d: Date) => d.toISOString().slice(0, 10)

export const isDateKey = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(keyToUtcNoon(value).getTime())
export const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

export function addDays(key: string, days: number) {
  const d = keyToUtcNoon(key)
  d.setUTCDate(d.getUTCDate() + days)
  return utcNoonToKey(d)
}

export function addMonths(key: string, months: number) {
  const d = keyToUtcNoon(`${key.slice(0, 7)}-01`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return utcNoonToKey(d)
}

// 0 = Sunday
export const weekday = (key: string) => keyToUtcNoon(key).getUTCDay()

// The Sunday on or before this date
export const startOfWeek = (key: string) => addDays(key, -weekday(key))

export const startOfMonth = (key: string) => `${key.slice(0, 7)}-01`

// "Monday, January 4, 2027" / "Mon, Jan 4" / "January 2027"
export const formatDayLong = (key: string) =>
  keyToUtcNoon(key).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" })
export const formatDayShort = (key: string) =>
  keyToUtcNoon(key).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })
export const formatMonth = (key: string) =>
  keyToUtcNoon(key).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" })
export const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

// "4:30 – 5:15 PM", or "All day"
export function formatTimeRange(item: { startsAt: Date; endsAt: Date; allDay: boolean }) {
  if (item.allDay) return "All day"
  const start = formatTime(item.startsAt)
  const end = formatTime(item.endsAt)
  const startPeriod = start.slice(-2)
  return end.endsWith(startPeriod) ? `${start.slice(0, -3)} – ${end}` : `${start} – ${end}`
}
