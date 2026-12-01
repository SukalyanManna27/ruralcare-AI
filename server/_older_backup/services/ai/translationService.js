import { generateJson } from './aiProvider.js';
import { EXTRACTION_SYSTEM_PROMPT } from './prompts.js';
import { validateExtraction } from './validators.js';

// Turns a spoken/typed note (English, Bengali or Hindi) into structured fields.
// The result is only a SUGGESTION. The frontend shows it to the health worker,
// who must confirm it before anything is saved.
export const extractFromText = async ({ text, languageHint }) => {
  const raw = await generateJson({
    systemPrompt: EXTRACTION_SYSTEM_PROMPT,
    userPrompt: `Language hint: ${languageHint || 'auto'}\nNote:\n"""${text}"""`,
  });
  return validateExtraction(raw);
};
