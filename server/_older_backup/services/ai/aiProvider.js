import AppError from '../../utils/AppError.js';
import { getAiConfig } from '../../config/ai.js';
import { generateWithGemini } from './providers/geminiProvider.js';

// Register each provider adapter here. AI_PROVIDER in .env picks one.
const providers = {
  gemini: generateWithGemini,
};

// Turns the model's text into a JavaScript object, or throws a controlled error.
const parseJson = (text) => {
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AppError('The AI returned a response that could not be read. Please try again.', 502);
  }
};

// The only function the rest of the app uses to talk to an AI.
export const generateJson = async ({ systemPrompt, userPrompt }) => {
  const config = getAiConfig();
  const provider = providers[config.provider];
  if (!provider) throw new AppError(`Unknown AI provider "${config.provider}".`, 500);
  if (!config.apiKey) {
    throw new AppError('AI assistance is not configured on this server (AI_API_KEY is empty).', 503);
  }
  const text = await provider({ systemPrompt, userPrompt });
  return parseJson(text);
};
