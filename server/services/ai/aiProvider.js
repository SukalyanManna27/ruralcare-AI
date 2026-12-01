const { getAiConfig } = require('../../config/ai');
const ApiError = require('../../utils/ApiError');

const providers = {
  anthropic: () => require('./providers/anthropicProvider'),
};

// Returns a function: ({ system, prompt }) => text. All AI services call this, never an SDK directly.
async function generateText(request) {
  const config = getAiConfig();
  if (!config.apiKey) {
    throw new ApiError(503, 'AI assistance is not set up on this server. You can continue without it.');
  }
  const load = providers[config.provider];
  if (!load) throw new ApiError(503, `Unknown AI provider "${config.provider}"`);

  try {
    return await load().generateText(request);
  } catch (error) {
    // Log the reason (no patient data in it) but show the user a calm message.
    console.error('AI provider error:', error.status || '', error.message);
    throw new ApiError(502, 'The AI service could not be reached. You can continue without it.');
  }
}

module.exports = { generateText };
