const mongoose = require('mongoose');
const crypto = require('crypto');
const { calculateAge } = require('../utils/helpers');

const patientSchema = new mongoose.Schema(
  {
    // Short readable id the health worker can tell the patient, e.g. RC-3FA9C1
    patientCode: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'], required: true },
    phone: { type: String, trim: true },
    address: {
      village: { type: String, trim: true },
      district: { type: String, trim: true },
      state: { type: String, trim: true },
    },
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relation: { type: String, trim: true },
    },
    bloodGroup: { type: String, enum: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], default: '' },
    allergies: [{ type: String, trim: true }],
    currentMedications: [{ type: String, trim: true }],
    registeredFacility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Medical history, consultations, vitals, reports, referrals and follow-ups live in their own
// collections and point back to the patient. This keeps the patient document small.

patientSchema.virtual('age').get(function getAge() {
  return calculateAge(this.dateOfBirth);
});

patientSchema.pre('validate', function createPatientCode() {
  if (!this.patientCode) {
    this.patientCode = `RC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
});

patientSchema.index({ name: 1 });
patientSchema.index({ phone: 1 });

module.exports = mongoose.model('Patient', patientSchema);
