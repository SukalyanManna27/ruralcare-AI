const Consultation = require('../models/Consultation');
const FollowUp = require('../models/FollowUp');
const MedicalRecord = require('../models/MedicalRecord');
const Patient = require('../models/Patient');
const Referral = require('../models/Referral');
const ApiError = require('../utils/ApiError');
const { AI_DISCLAIMER } = require('../utils/constants');
const { loadConsultationForUser } = require('../services/consultationService');
const { generateAssessment, buildAssessmentInput } = require('../services/ai/assessmentService');
const { generateSummary, buildSummaryInput } = require('../services/ai/summaryService');
const { extractFromText } = require('../services/ai/translationService');
const { audit } = require('../services/auditService');

async function loadPatientAndConditions(patientId) {
  const patient = await Patient.findById(patientId);
  if (!patient) throw new ApiError(404, 'Patient not found');
  const records = await MedicalRecord.find({ patient: patientId, type: 'CONDITION' }).select('title description');
  return { patient, conditions: records.map((r) => (r.description ? `${r.title}: ${r.description}` : r.title)) };
}

// POST /api/ai/assessment
async function assessment(req, res) {
  const consultation = await loadConsultationForUser(req.body.consultationId, req.user);
  if (consultation.status === 'COMPLETED') throw new ApiError(400, 'This consultation is already completed');

  const { patient, conditions } = await loadPatientAndConditions(consultation.patient);
  const result = await generateAssessment(buildAssessmentInput({ patient, consultation, conditions }));

  // Stored in its own field, separate from the doctor's decision. Only valid output reaches this line.
  consultation.aiAssessment = { ...result, generatedAt: new Date() };
  await consultation.save();

  await audit(req, 'AI_ASSESSMENT', 'Consultation', consultation._id);
  res.json({ assessment: consultation.aiAssessment, disclaimer: AI_DISCLAIMER });
}

// POST /api/ai/patient-summary
async function patientSummary(req, res) {
  const consultation = await loadConsultationForUser(req.body.consultationId, req.user);
  const { patient, conditions } = await loadPatientAndConditions(consultation.patient);

  const [previousConsultations, referrals, followUps] = await Promise.all([
    Consultation.find({ patient: patient._id, status: 'COMPLETED', _id: { $ne: consultation._id } }).sort({ createdAt: -1 }).limit(5),
    Referral.find({ patient: patient._id, status: { $in: ['CREATED', 'ACCEPTED', 'SCHEDULED'] } }),
    FollowUp.find({ patient: patient._id, status: 'PENDING' }),
  ]);

  const text = await generateSummary(buildSummaryInput({ patient, consultation, conditions, previousConsultations, referrals, followUps }));
  consultation.aiSummary = { text, generatedAt: new Date(), generatedBy: req.user._id };
  await consultation.save();

  await audit(req, 'AI_SUMMARY', 'Consultation', consultation._id);
  res.json({ summary: { text, generatedAt: consultation.aiSummary.generatedAt }, disclaimer: AI_DISCLAIMER });
}

// POST /api/ai/extract  (suggestion only, nothing is saved)
async function extract(req, res) {
  const extracted = await extractFromText(req.body);
  await audit(req, 'AI_EXTRACT', 'Consultation');
  res.json({ extracted, disclaimer: AI_DISCLAIMER });
}

module.exports = { assessment, patientSummary, extract };
