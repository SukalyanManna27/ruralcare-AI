const mongoose = require('mongoose');

// One entry in a patient's long-term history: a known condition or an uploaded report summary.
// (Reports are stored as text notes in this version. File upload is not included.)
const medicalRecordSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    type: { type: String, enum: ['CONDITION', 'REPORT'], required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    recordedDate: { type: String }, // 'YYYY-MM-DD'
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
