const AnthropicModule = require('@anthropic-ai/sdk');
const { getAiConfig } = require('../../../config/ai');

const Anthropic = AnthropicModule.default || AnthropicModule;

// The ONLY file that knows about Anthropic. To switch provider, add another file with the
// same function (generateText) and register it in aiProvider.js. Nothing else changes.
async function generateText({ system, prompt }) {
  const config = getAiConfig();
  const client = new Anthropic({ apiKey: config.apiKey, timeout: config.timeoutMs, maxRetries: 1 });
  const response = await client.messages.create({
    model: config.model,
    max_tokens: config.maxTokens,
    temperature: 0.2, // low randomness: we want steady, factual output
    system,
    messages: [{ role: 'user', content: prompt }],
  });
  return response.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
}

module.exports = { generateText };
