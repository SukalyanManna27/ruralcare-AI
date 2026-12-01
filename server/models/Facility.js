const mongoose = require('mongoose');
const { FACILITY_TYPES } = require('../utils/constants');

const facilitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: FACILITY_TYPES, required: true },
    location: {
      village: { type: String, trim: true },
      district: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      address: { type: String, trim: true },
    },
    departments: [{ type: String, trim: true }],
    services: [{ type: String, trim: true }],
    contact: {
      phone: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Doctors are not stored inside the facility. They are Users whose "facility" points here,
// so there is only one place to change when a doctor moves.
module.exports = mongoose.model('Facility', facilitySchema);
