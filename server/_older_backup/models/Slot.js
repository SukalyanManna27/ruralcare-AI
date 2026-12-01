import mongoose from 'mongoose';

// An available time a doctor has opened for booking.
// date is "YYYY-MM-DD" and startTime is "HH:MM" (plain strings avoid time-zone surprises).
const slotSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    isBooked: { type: Boolean, default: false },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
  },
  { timestamps: true }
);

// A doctor cannot have two slots at the same date and time.
slotSchema.index({ doctor: 1, date: 1, startTime: 1 }, { unique: true });
slotSchema.index({ facility: 1, date: 1 });

export default mongoose.model('Slot', slotSchema);
