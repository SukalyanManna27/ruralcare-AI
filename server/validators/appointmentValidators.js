const { z, objectId, dateString, timeString, text } = require('./common');
const { APPOINTMENT_TYPES } = require('../utils/constants');

const createAppointmentSchema = z.object({
  patientId: objectId.optional(), // patients booking for themselves can omit this
  doctorId: objectId,
  date: dateString,
  time: timeString,
  type: z.enum(APPOINTMENT_TYPES).default('CONSULTATION'),
  referralId: objectId.optional(),
  reason: text(300).optional(),
});

const updateAppointmentSchema = z.object({
  status: z.enum(['COMPLETED', 'CANCELLED', 'MISSED']),
});

module.exports = { createAppointmentSchema, updateAppointmentSchema };
