const mongoose = require('mongoose');
const { APPOINTMENT_STATUSES, APPOINTMENT_TYPES } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: ObjectId, ref: 'User', required: true },
    facility: { type: ObjectId, ref: 'Facility', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    time: { type: String, required: true }, // 'HH:MM'
    type: { type: String, enum: APPOINTMENT_TYPES, default: 'CONSULTATION' },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'BOOKED' },
    referral: { type: ObjectId, ref: 'Referral' },
    reason: { type: String, trim: true },
    bookedBy: { type: ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// The database itself refuses a second BOOKED appointment for the same doctor, date and time.
// This protects against two people booking the same slot at the same moment.
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: 'BOOKED' } }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
