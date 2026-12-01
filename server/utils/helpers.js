// Small date and string helpers. All "calendar dates" in this app are plain
// 'YYYY-MM-DD' strings in the facility time zone (APP_TIMEZONE). This avoids the
// classic bug where a date shifts by one day between server and browser.

function getTimeZone() {
  return process.env.APP_TIMEZONE || 'Asia/Kolkata';
}

// Returns today's date as 'YYYY-MM-DD' in the configured time zone.
function todayString(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: getTimeZone() }).format(now);
}

// Returns the current clock time as 'HH:MM' in the configured time zone.
function nowTimeString(now = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: getTimeZone(),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);
}

// Adds days to a 'YYYY-MM-DD' string (UTC maths on a date-only value is safe).
function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function calculateAge(dateOfBirth, now = new Date()) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const hadBirthday =
    now.getUTCMonth() > dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() >= dob.getUTCDate());
  if (!hadBirthday) age -= 1;
  return age;
}

// Users type search text into a regex query; escape it so "(" or "*" cannot break or abuse it.
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 'HH:MM' -> minutes since midnight
function timeToMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

module.exports = {
  todayString,
  nowTimeString,
  addDays,
  calculateAge,
  escapeRegex,
  timeToMinutes,
  minutesToTime,
};
