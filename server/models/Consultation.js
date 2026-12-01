const mongoose = require('mongoose');
const { PRIORITIES, CONSULTATION_STATUSES, DOCTOR_DECISIONS } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const vitalsSchema = new mongoose.Schema(
  {
    temperature: Number, // degrees Fahrenheit
    systolic: Number, // blood pressure, mmHg
    diastolic: Number,
    heartRate: Number, // beats per minute
    spo2: Number, // percent
    respiratoryRate: Number, // breaths per minute
    weight: Number, // kg
  },
  { _id: false }
);

// What the AI said. Stored separately from doctorDecision on purpose:
// the AI output is decision support, the doctor's decision is the official clinical action.
const aiAssessmentSchema = new mongoose.Schema(
  {
    priority: { type: String, enum: PRIORITIES },
    summary: String,
    concerningFactors: [String],
    missingInformation: [String],
    suggestedNextStep: String,
    generatedAt: Date,
    reviewedBy: { type: ObjectId, ref: 'User' }, // the health worker who reviewed it
    reviewedAt: Date,
  },
  { _id: false }
);

const aiSummarySchema = new mongoose.Schema(
  { text: String, generatedAt: Date, generatedBy: { type: ObjectId, ref: 'User' } },
  { _id: false }
);

const doctorDecisionSchema = new mongoose.Schema(
  {
    decision: { type: String, enum: DOCTOR_DECISIONS, required: true },
    notes: { type: String, trim: true },
    decidedBy: { type: ObjectId, ref: 'User', required: true },
    decidedAt: { type: Date, required: true },
  },
  { _id: false }
);

const consultationSchema = new mongoose.Schema(
  {
    patient: { type: ObjectId, ref: 'Patient', required: true, index: true },
    healthWorker: { type: ObjectId, ref: 'User', required: true },
    doctor: { type: ObjectId, ref: 'User' }, // set when the health worker sends the case to a doctor
    facility: { type: ObjectId, ref: 'Facility' },
    visitDate: { type: String, required: true, index: true }, // 'YYYY-MM-DD'
    symptoms: [{ type: String, trim: true }],
    symptomNotes: { type: String, trim: true }, // free-text description
    duration: { type: String, trim: true }, // e.g. "4 days"
    vitals: vitalsSchema,
    clinicalNotes: { type: String, trim: true }, // written by the doctor
    status: { type: String, enum: CONSULTATION_STATUSES, default: 'DRAFT', index: true },
    // The queue priority is chosen by a person (default NORMAL). The AI only suggests.
    queuePriority: { type: String, enum: PRIORITIES, default: 'NORMAL' },
    sentToDoctorAt: Date,
    aiAssessment: aiAssessmentSchema,
    aiSummary: aiSummarySchema,
    doctorDecision: doctorDecisionSchema,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Consultation', consultationSchema);
