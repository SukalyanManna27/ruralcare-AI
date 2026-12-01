import Consultation from '../models/Consultation.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { asyncHandler, cleanStringList, startOfToday } from '../utils/helpers.js';
import { PRIORITY_RANK, ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';

const populateConsultation = (query) =>
  query
    .populate('patient', 'name dateOfBirth gender phone allergies currentMedications')
    .populate('doctor healthWorker', 'name')
    .populate('facility', 'name');

// Fields a health worker can set when creating/editing the intake part of a visit.
const intakeFields = (body) => {
  const data = {};
  if (body.symptoms !== undefined) data.symptoms = cleanStringList(body.symptoms);
  if (body.symptomNotes !== undefined) data.symptomNotes = body.symptomNotes;
  if (body.symptomDuration !== undefined) data.symptomDuration = body.symptomDuration;
  if (body.vitals !== undefined) data.vitals = body.vitals;
  if (body.relevantHistory !== undefined) data.relevantHistory = cleanStringList(body.relevantHistory);
  return data;
};

const loadConsultation = async (id) => {
  const consultation = await Consultation.findById(id);
  if (!consultation) throw new AppError('Consultation not found.', 404);
  return consultation;
};

const assertAssignedDoctor = (consultation, user) => {
  if (String(consultation.doctor) !== String(user._id)) {
    throw new AppError('Only the assigned doctor can do this.', 403);
  }
};

// POST /api/consultations   (health worker)
export const createConsultation = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) throw new AppError('Patient not found.', 404);

  const doctor = await User.findOne({ _id: req.body.doctorId, role: ROLES.DOCTOR, isActive: true });
  if (!doctor) throw new AppError('Doctor not found.', 404);

  const data = intakeFields(req.body);
  // If the health worker did not list relevant history, use the patient's recorded conditions.
  if (!data.relevantHistory?.length) {
    const conditions = await MedicalRecord.find({ patient: patient._id, recordType: 'CONDITION' });
    data.relevantHistory = conditions.map((record) => record.title.toLowerCase());
  }

  const consultation = await Consultation.create({
    ...data,
    patient: patient._id,
    doctor: doctor._id,
    healthWorker: req.user._id,
    facility: req.user.facility,
  });

  await logAudit(req, 'CREATE_CONSULTATION', 'Consultation', consultation._id);
  res.status(201).json({ success: true, consultation });
});

// GET /api/consultations  ?today=true&status=WAITING
// Doctors see their own, health workers see the ones they created, admins see all.
export const listConsultations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.DOCTOR) filter.doctor = req.user._id;
  if (req.user.role === ROLES.HEALTH_WORKER) filter.healthWorker = req.user._id;
  if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };
  if (req.query.today === 'true') filter.createdAt = { $gte: startOfToday() };

  const consultations = await populateConsultation(Consultation.find(filter).sort({ createdAt: -1 }).limit(100));
  res.json({ success: true, consultations });
});

// GET /api/consultations/queue
// The waiting list, ordered by plain rules: AI priority (urgent first), then arrival time.
// A visit without an AI assessment counts as NORMAL. The order is decided by this code,
// not by the AI, and a person can always see why a patient is where they are.
export const getQueue = asyncHandler(async (req, res) => {
  const filter = { status: { $in: ['WAITING', 'IN_PROGRESS'] } };
  if (req.user.role === ROLES.DOCTOR) filter.doctor = req.user._id;
  if (req.user.role === ROLES.HEALTH_WORKER) filter.healthWorker = req.user._id;

  const waiting = await populateConsultation(Consultation.find(filter));
  const rankOf = (item) => PRIORITY_RANK[item.aiAssessment?.priority] ?? 0;
  waiting.sort((a, b) => rankOf(b) - rankOf(a) || a.createdAt - b.createdAt);

  res.json({ success: true, queue: waiting });
});

// GET /api/consultations/:id
export const getConsultation = asyncHandler(async (req, res) => {
  const query = populateConsultation(Consultation.findById(req.params.id));
  const consultation = await query;
  if (!consultation) throw new AppError('Consultation not found.', 404);

  if (req.user.role === ROLES.PATIENT) {
    const patient = await Patient.findById(consultation.patient._id);
    if (String(patient.user) !== String(req.user._id)) throw new AppError('Not allowed.', 403);
    consultation.aiAssessment = undefined; // professionals only
  }
  res.json({ success: true, consultation });
});

// GET /api/patients/:id/consultations   (access checked by loadPatientWithAccess)
export const listForPatient = asyncHandler(async (req, res) => {
  const query = Consultation.find({ patient: req.patient._id })
    .sort({ createdAt: -1 })
    .populate('doctor healthWorker', 'name');
  if (req.user.role === ROLES.PATIENT) query.select('-aiAssessment');
  res.json({ success: true, consultations: await query });
});

// PATCH /api/consultations/:id   (health worker or doctor) - edit symptoms and vitals
export const updateConsultation = asyncHandler(async (req, res) => {
  const consultation = await loadConsultation(req.params.id);
  if (consultation.status === 'COMPLETED') {
    throw new AppError('A completed consultation cannot be edited.', 409);
  }

  Object.assign(consultation, intakeFields(req.body));
  // The AI looked at the old data, so mark its result as outdated.
  if (consultation.aiAssessment?.priority) consultation.aiAssessment.isOutdated = true;
  await consultation.save();

  await logAudit(req, 'UPDATE_CONSULTATION', 'Consultation', consultation._id);
  res.json({ success: true, consultation });
});

// PATCH /api/consultations/:id/clinical   (assigned doctor) - clinical notes
export const updateClinicalNotes = asyncHandler(async (req, res) => {
  const consultation = await loadConsultation(req.params.id);
  assertAssignedDoctor(consultation, req.user);
  if (consultation.status === 'COMPLETED') throw new AppError('This consultation is already completed.', 409);

  consultation.clinicalNotes = req.body.clinicalNotes;
  if (consultation.status === 'WAITING') consultation.status = 'IN_PROGRESS';
  await consultation.save();

  await logAudit(req, 'UPDATE_CLINICAL_NOTES', 'Consultation', consultation._id);
  res.json({ success: true, consultation });
});

// PUT /api/consultations/:id/decision   (assigned doctor)
// This is the official clinical decision. It is stored separately from the AI assessment.
export const recordDecision = asyncHandler(async (req, res) => {
  const consultation = await loadConsultation(req.params.id);
  assertAssignedDoctor(consultation, req.user);
  if (consultation.status === 'COMPLETED') throw new AppError('A decision was already recorded.', 409);

  consultation.doctorDecision = {
    decision: req.body.decision,
    notes: req.body.notes,
    decidedBy: req.user._id,
    decidedAt: new Date(),
  };
  if (req.body.clinicalNotes !== undefined) consultation.clinicalNotes = req.body.clinicalNotes;
  consultation.status = 'COMPLETED';
  await consultation.save();

  await logAudit(req, 'DOCTOR_DECISION', 'Consultation', consultation._id, `decision=${req.body.decision}`);
  res.json({ success: true, consultation });
});

// PATCH /api/consultations/:id/ai-review   - a person confirms they have read the AI result
export const reviewAiAssessment = asyncHandler(async (req, res) => {
  const consultation = await loadConsultation(req.params.id);
  if (!consultation.aiAssessment?.priority) throw new AppError('There is no AI assessment to review.', 400);

  consultation.aiAssessment.reviewedBy = req.user._id;
  consultation.aiAssessment.reviewedAt = new Date();
  await consultation.save();

  await logAudit(req, 'REVIEW_AI_ASSESSMENT', 'Consultation', consultation._id);
  res.json({ success: true, consultation });
});
