const Appointment = require('../models/Appointment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { todayString, nowTimeString, timeToMinutes, minutesToTime } = require('../utils/helpers');

// Pure function (easy to test): turns a doctor's weekly hours into bookable times for one date.
function generateSlots({ availability = [], date, bookedTimes = [], today, nowTime }) {
  if (date < today) return [];
  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
  const taken = new Set(bookedTimes);
  const slots = [];

  availability
    .filter((window) => window.dayOfWeek === dayOfWeek)
    .forEach((window) => {
      const slotLength = window.slotMinutes || 20;
      const end = timeToMinutes(window.endTime);
      for (let start = timeToMinutes(window.startTime); start + slotLength <= end; start += slotLength) {
        const time = minutesToTime(start);
        const alreadyPassed = date === today && time <= nowTime;
        if (!taken.has(time) && !alreadyPassed) slots.push(time);
      }
    });

  return [...new Set(slots)].sort();
}

async function getFreeSlots(doctorId, date) {
  const doctor = await User.findOne({ _id: doctorId, role: 'DOCTOR', isActive: true });
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  const booked = await Appointment.find({ doctor: doctorId, date, status: 'BOOKED' }).select('time');
  return generateSlots({
    availability: doctor.availability,
    date,
    bookedTimes: booked.map((appointment) => appointment.time),
    today: todayString(),
    nowTime: nowTimeString(),
  });
}

module.exports = { generateSlots, getFreeSlots };
