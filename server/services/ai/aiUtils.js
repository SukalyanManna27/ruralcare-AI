const ApiError = require('../../utils/ApiError');

function invalidAiOutput() {
  return new ApiError(502, 'The AI returned an unusable answer. Please try again, or continue without it.');
}

// Models sometimes wrap JSON in ```json fences or add a sentence around it. Find the JSON object.
function parseJsonObject(text) {
  const cleaned = String(text).replace(/```json|```/gi, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw invalidAiOutput();
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw invalidAiOutput();
  }
}

// A safety net (not a guarantee) against wording the product must never show:
// diagnosing the patient directly, or giving drug doses / prescriptions.
const UNSAFE_PATTERNS = [
  /\byou (have|are having|are suffering|likely have)\b/i,
  /\b(the )?patient (has|is suffering from|is having) (a |an )?(pneumonia|heart attack|stroke|cancer|tuberculosis|malaria|dengue|covid)/i,
  /\bdiagnosed with\b/i,
  /\b\d+(\.\d+)?\s?(mg|mcg|ml)\b/i,
  /\b(prescribe|prescribed|take \w+ tablets?)\b/i,
];

function hasUnsafeLanguage(text) {
  return UNSAFE_PATTERNS.some((pattern) => pattern.test(text));
}

function requireText(value, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) throw invalidAiOutput();
  if (hasUnsafeLanguage(value)) throw invalidAiOutput();
  return value.trim();
}

function cleanList(value, { maxItems, maxLength, checkSafety = true }) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw invalidAiOutput();
  return value
    .filter((item) => typeof item === 'string' && item.trim())
    .slice(0, maxItems)
    .map((item) => {
      if (item.length > maxLength || (checkSafety && hasUnsafeLanguage(item))) throw invalidAiOutput();
      return item.trim();
    });
}

module.exports = { parseJsonObject, hasUnsafeLanguage, requireText, cleanList, invalidAiOutput };
