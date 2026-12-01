import { calculateAge } from '../../utils/helpers.js';
import { generateJson } from './aiProvider.js';
import { SUMMARY_SYSTEM_PROMPT } from './prompts.js';
import { validateSummary } from './validators.js';

const formatVitals = (v = {}) => {
  const vitals = {};
  if (v.temperature != null) vitals.temperatureF = v.temperature;
  if (v.systolic != null && v.diastolic != null) vitals.bloodPressure = `${v.systolic}/${v.diastolic}`;
  if (v.heartRate != null) vitals.heartRate = v.heartRate;
  if (v.spo2 != null) vitals.spo2 = v.spo2;
  if (v.respiratoryRate != null) vitals.respiratoryRate = v.respiratoryRate;
  if (v.weight != null) vitals.weightKg = v.weight;
  return vitals;
};

const describeVisit = (consultation) => ({
  date: consultation.createdAt.toISOString().slice(0, 10),
  symptoms: consultation.symptoms,
  otherSymptomDescription: consultation.symptomNotes || undefined,
  duration: consultation.symptomDuration || undefined,
  vitals: formatVitals(consultation.vitals),
});

// `data` is loaded by the controller from MongoDB. Names and contact details are left out.
export const buildSummaryInput = ({ patient, records, previousConsultations, currentConsultation, referrals, followUps }) => ({
  age: calculateAge(patient.dateOfBirth),
  gender: patient.gender,
  allergies: patient.allergies,
  currentMedications: patient.currentMedications,
  recordedConditions: records.filter((r) => r.recordType === 'CONDITION').map((r) => r.title),
  otherRecords: records
    .filter((r) => r.recordType !== 'CONDITION')
    .map((r) => `${r.recordType}: ${r.title}`),
  previousConsultations: previousConsultations.map((c) => ({
    ...describeVisit(c),
    doctorDecision: c.doctorDecision?.decision,
    doctorNotes: c.doctorDecision?.notes || c.clinicalNotes || undefined,
  })),
  currentVisit: currentConsultation ? describeVisit(currentConsultation) : null,
  openReferrals: referrals.map((r) => ({ department: r.department, status: r.status, priority: r.priority })),
  pendingFollowUps: followUps.map((f) => ({
    date: f.followUpDate.toISOString().slice(0, 10),
    reason: f.reason,
    status: f.status,
  })),
});

export const generateSummary = async (input) => {
  const raw = await generateJson({
    systemPrompt: SUMMARY_SYSTEM_PROMPT,
    userPrompt: `Patient record:\n${JSON.stringify(input, null, 2)}`,
  });
  return validateSummary(raw);
};
