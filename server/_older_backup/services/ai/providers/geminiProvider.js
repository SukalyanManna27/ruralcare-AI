import AppError from '../../../utils/AppError.js';
import { getAiConfig } from '../../../config/ai.js';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

// The Gemini adapter. It has ONE job: send a prompt, return the raw text the model wrote.
// To use a different AI provider later, write another file with the same function
// shape and register it in aiProvider.js. Nothing else in the app changes.
export const generateWithGemini = async ({ systemPrompt, userPrompt }) => {
  const config = getAiConfig();
  const url = `${GEMINI_BASE_URL}/models/${config.model}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey, // sent in a header so it never appears in URLs/logs
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    });

    if (!response.ok) {
      console.error(`Gemini request failed with status ${response.status}`);
      throw new AppError('The AI service could not complete the request. Please try again.', 502);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text).join('') || '';
    if (!text) throw new AppError('The AI service returned an empty response.', 502);
    return text;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error.name === 'AbortError') {
      throw new AppError('The AI service took too long to respond. Please try again.', 504);
    }
    console.error('Gemini request error:', error.message);
    throw new AppError('The AI service is currently unreachable.', 502);
  } finally {
    clearTimeout(timer);
  }
};
