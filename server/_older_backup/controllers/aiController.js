import Consultation from '../models/Consultation.js';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Referral from '../models/Referral.js';
import FollowUp from '../models/FollowUp.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/helpers.js';
import { AI_DISCLAIMER, OPEN_REFERRAL_STATUSES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';
import { buildAssessmentInput, generateAssessment } from '../services/ai/assessmentService.js';
import { buildSummaryInput, generateSummary } from '../services/ai/summaryService.js';
import { extractFromText } from '../services/ai/translationService.js';

// POST /api/ai/assessment   body: { consultationId }
// The controller loads the data from MongoDB; the browser never sends clinical data to the AI.
export const createAssessment = asyncHandler(async (req, res) => {
  const consultation = await Consultation.findById(req.body.consultationId);
  if (!consultation) throw new AppError('Consultation not found.', 404);
  if (consultation.status === 'COMPLETED') {
    throw new AppError('This consultation is completed. An AI assessment can no longer be generated.', 409);
  }
  const patient = await Patient.findById(consultation.patient);

  const hasData = consultation.symptoms.length || consultation.symptomNotes;
  if (!hasData) throw new AppError('Add at least one symptom before running the assessment.', 400);

  const input = buildAssessmentInput(consultation, patient);
  const result = await generateAssessment(input); // validated, or a controlled error is thrown

  // Saved on the consultation, separate from the doctor's decision.
  consultation.aiAssessment = {
    ...result,
    generatedAt: new Date(),
    generatedBy: req.user._id,
    isOutdated: false,
  };
  await consultation.save();

  await logAudit(req, 'AI_ASSESSMENT', 'Consultation', consultation._id, `priority=${result.priority}`);
  res.json({ success: true, assessment: consultation.aiAssessment, disclaimer: AI_DISCLAIMER });
});

// POST /api/ai/patient-summary   body: { patientId, consultationId? }
export const createPatientSummary = asyncHandler(async (req, res) => {
  const { patientId, consultationId } = req.body;
  const patient = await Patient.findById(patientId);
  if (!patient) throw new AppError('Patient not found.', 404);

  let currentConsultation = null;
  if (consultationId) {
    currentConsultation = await Consultation.findById(consultationId);
    if (!currentConsultation || String(currentConsultation.patient) !== String(patient._id)) {
      throw new AppError('Consultation not found for this patient.', 404);
    }
  }

  // Past visits only: leave out the current one, it is sent separately as "currentVisit".
  const pastVisitFilter = { patient: patient._id };
  if (currentConsultation) pastVisitFilter._id = { $ne: currentConsultation._id };

  const [records, previousConsultations, referrals, followUps] = await Promise.all([
    MedicalRecord.find({ patient: patient._id }).sort({ recordDate: -1 }).limit(30),
    Consultation.find(pastVisitFilter).sort({ createdAt: -1 }).limit(5),
    Referral.find({ patient: patient._id, status: { $in: OPEN_REFERRAL_STATUSES } }),
    FollowUp.find({ patient: patient._id, status: { $in: ['PENDING', 'OVERDUE'] } }),
  ]);

  const input = buildSummaryInput({
    patient,
    records,
    previousConsultations,
    currentConsultation,
    referrals,
    followUps,
  });
  const summary = await generateSummary(input);

  await logAudit(req, 'AI_PATIENT_SUMMARY', 'Patient', patient._id);
  res.json({ success: true, summary, generatedAt: new Date(), disclaimer: AI_DISCLAIMER });
});

// POST /api/ai/extract   body: { text, language? }
// Returns SUGGESTED fields only. Nothing is saved here - the health worker confirms in the UI.
export const extractFields = asyncHandler(async (req, res) => {
  const extracted = await extractFromText({ text: req.body.text, languageHint: req.body.language });
  await logAudit(req, 'AI_EXTRACT', 'Note', undefined, `language=${extracted.detectedLanguage}`);
  res.json({ success: true, extracted, requiresConfirmation: true, disclaimer: AI_DISCLAIMER });
});
