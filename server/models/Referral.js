const mongoose = require('mongoose');
const { PRIORITIES, REFERRAL_STATUSES } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const referralSchema = new mongoose.Schema(
  {
    patient: { type: ObjectId, ref: 'Patient', required: true, index: true },
    consultation: { type: ObjectId, ref: 'Consultation' },
    referringFacility: { type: ObjectId, ref: 'Facility', required: true },
    receivingFacility: { type: ObjectId, ref: 'Facility', required: true },
    department: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true },
    priority: { type: String, enum: PRIORITIES, default: 'NORMAL' },
    notes: { type: String, trim: true },
    status: { type: String, enum: REFERRAL_STATUSES, default: 'CREATED', index: true },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    appointment: { type: ObjectId, ref: 'Appointment' },
    // A simple audit trail of every status change.
    statusHistory: [
      {
        _id: false,
        status: String,
        changedBy: { type: ObjectId, ref: 'User' },
        changedAt: Date,
        note: String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Referral', referralSchema);
