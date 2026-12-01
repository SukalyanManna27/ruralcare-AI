const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constants');

// A doctor's weekly working hours. Bookable slots are calculated from these (see appointmentService).
const availabilitySchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, min: 0, max: 6, required: true }, // 0 = Sunday
    startTime: { type: String, required: true }, // 'HH:MM'
    endTime: { type: String, required: true },
    slotMinutes: { type: Number, min: 5, max: 120, default: 20 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false means queries do NOT return the hash unless we ask for it with .select('+password')
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    phone: { type: String, trim: true },
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility' },
    specialization: { type: String, trim: true }, // doctors only
    availability: [availabilitySchema], // doctors only
    patientProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' }, // patient accounts only
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash the password only when it was set or changed.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Never send the password hash to a client, even if a query asked for it (login does).
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

userSchema.methods.matchPassword = function matchPassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
