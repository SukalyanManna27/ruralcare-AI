const Consultation = require('../models/Consultation');
const Patient = require('../models/Patient');
const Referral = require('../models/Referral');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { todayString } = require('../utils/helpers');
const { loadConsultationForUser } = require('../services/consultationService');
const { notifyPatient } = require('../services/notificationService');
const { audit } = require('../services/auditService');

const PATIENT_FIELDS = 'name dateOfBirth gender patientCode allergies currentMedications';

// POST /api/consultations  (health worker)
async function createConsultation(req, res) {
  const { patientId, ...fields } = req.body;
  if (!(await Patient.exists({ _id: patientId }))) throw new ApiError(404, 'Patient not found');

  const consultation = await Consultation.create({
    ...fields,
    patient: patientId,
    healthWorker: req.user._id,
    facility: req.user.facility,
    visitDate: todayString(),
    status: 'DRAFT',
  });
  await audit(req, 'CREATE_CONSULTATION', 'Consultation', consultation._id);
  res.status(201).json({ consultation });
}

// GET /api/consultations?status=  -> health worker: the ones they created, doctor: the ones assigned to them
async function listConsultations(req, res) {
  const filter = req.user.role === 'DOCTOR' ? { doctor: req.user._id } : { healthWorker: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const consultations = await Consultation.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('patient', PATIENT_FIELDS);
  res.json({ consultations });
}

// GET /api/consultations/:id
async function getConsultation(req, res) {
  const consultation = await loadConsultationForUser(req.params.id, req.user);
  await consultation.populate([
    { path: 'patient', select: PATIENT_FIELDS },
    { path: 'doctor', select: 'name specialization' },
    { path: 'healthWorker', select: 'name' },
    { path: 'facility', select: 'name' },
  ]);

  const data = consultation.toObject();
  if (req.user.role === 'PATIENT') {
    delete data.aiAssessment; // AI decision support is for staff only
    delete data.aiSummary;
  }
  res.json({ consultation: data });
}

// PUT /api/consultations/:id  (health worker, until the doctor completes it)
async function updateConsultation(req, res) {
  const consultation = await loadConsultationForUser(req.params.id, req.user);
  if (consultation.status === 'COMPLETED') throw new ApiError(400, 'A completed consultation cannot be edited');

  const { symptoms, symptomNotes, duration, vitals } = req.body;
  consultation.set({ symptoms, symptomNotes, duration, vitals: vitals || {} });

  // The AI output was based on the old data, so it is no longer valid. Clear it.
  consultation.aiAssessment = undefined;
  consultation.aiSummary = undefined;
  await consultation.save();

  await audit(req, 'UPDATE_CONSULTATION', 'Consultation', consultation._id);
  res.json({ consultation });
}

// POST /api/consultations/:id/send  (health worker hands the case to a doctor)
async function sendToDoctor(req, res) {
  const consultation = await loadConsultationForUser(req.params.id, req.user);
  if (consultation.status !== 'DRAFT') throw new ApiError(400, 'This consultation was already sent to a doctor');

  const doctor = await User.findOne({ _id: req.body.doctorId, role: 'DOCTOR', isActive: true });
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  consultation.doctor = doctor._id;
  consultation.queuePriority = req.body.queuePriority; // chosen by the health worker, not by AI
  consultation.sentToDoctorAt = new Date();
  consultation.status = 'WAITING';
  if (consultation.aiAssessment) {
    consultation.aiAssessment.reviewedBy = req.user._id;
    consultation.aiAssessment.reviewedAt = new Date();
  }
  await consultation.save();

  await audit(req, 'SEND_TO_DOCTOR', 'Consultation', consultation._id);
  res.json({ consultation });
}

// POST /api/consultations/:id/decision  (the assigned doctor)
async function recordDecision(req, res) {
  const consultation = await loadConsultationForUser(req.params.id, req.user);
  if (consultation.status !== 'WAITING') throw new ApiError(400, 'This consultation is not waiting for a decision');

  const { clinicalNotes, decision, decisionNotes } = req.body;
  if (decision === 'REFERRED' && !(await Referral.exists({ consultation: consultation._id }))) {
    throw new ApiError(400, 'Create the referral before recording a referral decision');
  }

  consultation.clinicalNotes = clinicalNotes;
  consultation.doctorDecision = { decision, notes: decisionNotes, decidedBy: req.user._id, decidedAt: new Date() };
  consultation.status = 'COMPLETED';
  await consultation.save();

  await notifyPatient(consultation.patient, 'Consultation completed', 'Your doctor has completed your consultation.');
  await audit(req, 'DOCTOR_DECISION', 'Consultation', consultation._id);
  res.json({ consultation });
}

module.exports = { createConsultation, listConsultations, getConsultation, updateConsultation, sendToDoctor, recordDecision };
