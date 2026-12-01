import { calculateAge } from '../../utils/helpers.js';
import { generateJson } from './aiProvider.js';
import { ASSESSMENT_SYSTEM_PROMPT } from './prompts.js';
import { validateAssessment } from './validators.js';

// Builds the smallest possible payload: age, symptoms, duration, vitals, relevant history.
// No name, phone, address or any other identifier is sent to the AI provider.
export const buildAssessmentInput = (consultation, patient) => {
  const v = consultation.vitals || {};
  const vitals = {};
  if (v.temperature != null) vitals.temperature = v.temperature;
  if (v.spo2 != null) vitals.spo2 = v.spo2;
  if (v.heartRate != null) vitals.heartRate = v.heartRate;
  if (v.respiratoryRate != null) vitals.respiratoryRate = v.respiratoryRate;
  if (v.systolic != null && v.diastolic != null) vitals.bloodPressure = `${v.systolic}/${v.diastolic}`;
  if (v.weight != null) vitals.weightKg = v.weight;

  return {
    age: calculateAge(patient.dateOfBirth),
    symptoms: consultation.symptoms,
    otherSymptomDescription: consultation.symptomNotes || undefined,
    duration: consultation.symptomDuration || undefined,
    vitals,
    relevantHistory: consultation.relevantHistory,
  };
};

export const generateAssessment = async (input) => {
  const raw = await generateJson({
    systemPrompt: ASSESSMENT_SYSTEM_PROMPT,
    userPrompt: `Patient information:\n${JSON.stringify(input, null, 2)}`,
  });
  return validateAssessment(raw);
};
