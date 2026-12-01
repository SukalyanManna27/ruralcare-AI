const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const followUpSchema = new mongoose.Schema(
  {
    patient: { type: ObjectId, ref: 'Patient', required: true, index: true },
    consultation: { type: ObjectId, ref: 'Consultation' },
    createdBy: { type: ObjectId, ref: 'User', required: true }, // the doctor
    assignedHealthWorker: { type: ObjectId, ref: 'User', required: true },
    dueDate: { type: String, required: true, index: true }, // 'YYYY-MM-DD'
    reason: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true },
    // Only PENDING, COMPLETED and MISSED are stored. OVERDUE is calculated
    // (PENDING + dueDate in the past) by followUpService so no background job is needed.
    status: { type: String, enum: ['PENDING', 'COMPLETED', 'MISSED'], default: 'PENDING', index: true },
    outcomeNote: { type: String, trim: true },
    completedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('FollowUp', followUpSchema);
