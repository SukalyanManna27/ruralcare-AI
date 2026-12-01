const { z, objectId } = require('./common');

// The client only sends ids. The backend collects the data itself, so the AI request can
// contain exactly the minimum needed (and never names, phone numbers or addresses).
const aiConsultationSchema = z.object({ consultationId: objectId });

const aiExtractSchema = z.object({
  text: z.string().trim().min(3, 'Please say or type something first').max(1500),
  language: z.enum(['en', 'hi', 'bn']).default('en'),
});

module.exports = { aiConsultationSchema, aiExtractSchema };
