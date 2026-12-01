const { z, objectId, dateString, text, requiredText } = require('./common');

const createFollowUpSchema = z.object({
  patientId: objectId,
  consultationId: objectId.optional(),
  assignedHealthWorkerId: objectId,
  dueDate: dateString,
  reason: requiredText(300),
  instructions: text(1000).optional(),
});

const updateFollowUpSchema = z.object({
  status: z.enum(['COMPLETED', 'MISSED']),
  outcomeNote: text(500).optional(),
});

module.exports = { createFollowUpSchema, updateFollowUpSchema };
