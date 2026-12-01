// AI settings are read when needed (not at import time) so .env is always loaded first.
function getAiConfig() {
  return {
    provider: process.env.AI_PROVIDER || 'anthropic',
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || 'claude-sonnet-5-5',
    maxTokens: 1200,
    timeoutMs: 30000,
  };
}

module.exports = { getAiConfig };
