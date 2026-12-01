import AppError from '../../utils/AppError.js';
import { PRIORITIES } from '../../utils/constants.js';

// Never trust AI output. Every response is checked here before it reaches the frontend
// or the database. Anything unexpected becomes a controlled error.

const fail = (reason) => {
  console.error('AI output rejected:', reason);
  throw new AppError(
    'The AI returned an unexpected response. Please try again or continue without AI assistance.',
    502
  );
};

// Phrases that would make the AI sound like it is diagnosing or prescribing.
const FORBIDDEN_PATTERNS = [
  /\byou (have|are having|suffer)\b/i,
  /\b(patient|he|she) (has|is suffering from) (pneumonia|diabetes|cancer|tuberculosis|malaria|dengue|covid|infarction|stroke)\b/i,
  /\bdiagnos(is is|ed with|ed as)\b/i,
  /\bprescrib/i,
  /\b\d+(\.\d+)?\s?(mg|mcg|ml|iu)\b/i,
];

const checkLanguage = (text) => {
  if (FORBIDDEN_PATTERNS.some((pattern) => pattern.test(text))) {
    fail('contains diagnostic or prescription language');
  }
};

const cleanText = (value, maxLength = 600) => {
  if (typeof value !== 'string') fail('expected a string');
  const text = value.trim().slice(0, maxLength);
  return text;
};

const cleanList = (value, maxItems = 10, maxLength = 300) => {
  if (!Array.isArray(value)) fail('expected an array');
  return value
    .filter((item) => typeof item === 'string' && item.trim())
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLength));
};

export const validateAssessment = (raw) => {
  if (!raw || typeof raw !== 'object') fail('not an object');
  const priority = typeof raw.priority === 'string' ? raw.priority.trim().toUpperCase() : '';
  if (!PRIORITIES.includes(priority)) fail(`invalid priority "${raw.priority}"`);

  const result = {
    priority,
    summary: cleanText(raw.summary),
    concerningFactors: cleanList(raw.concerningFactors),
    missingInformation: cleanList(raw.missingInformation),
    suggestedNextStep: cleanText(raw.suggestedNextStep, 200),
  };
  if (!result.summary || !result.suggestedNextStep) fail('missing summary or next step');

  checkLanguage(
    [result.summary, result.suggestedNextStep, ...result.concerningFactors, ...result.missingInformation].join(' ')
  );
  return result;
};

export const validateSummary = (raw) => {
  if (!raw || typeof raw !== 'object') fail('not an object');
  const result = {
    headline: cleanText(raw.headline, 200),
    relevantHistory: cleanList(raw.relevantHistory, 15),
    currentVisit: cleanText(raw.currentVisit, 800),
    recentVitals: cleanList(raw.recentVitals, 10, 100),
    previousConsultations: cleanList(raw.previousConsultations, 10, 400),
    pending: cleanList(raw.pending, 10),
  };
  checkLanguage(
    [result.headline, result.currentVisit, ...result.relevantHistory, ...result.previousConsultations, ...result.pending].join(' ')
  );
  return result;
};

export const validateExtraction = (raw) => {
  if (!raw || typeof raw !== 'object') fail('not an object');
  const symptoms = cleanList(raw.symptoms, 15, 60).map((item) => item.toLowerCase());
  const duration = raw.duration == null ? null : cleanText(raw.duration, 100) || null;
  const otherNotes = raw.otherNotes == null ? null : cleanText(raw.otherNotes, 500) || null;
  const detectedLanguage = typeof raw.detectedLanguage === 'string' ? raw.detectedLanguage.slice(0, 30) : 'Other';
  return { symptoms: [...new Set(symptoms)], duration, otherNotes, detectedLanguage };
};
