const { z, objectId, text, requiredText } = require('./common');
const { PRIORITIES, REFERRAL_STATUSES } = require('../utils/constants');

const createReferralSchema = z.object({
  patientId: objectId,
  consultationId: objectId.optional(),
  receivingFacilityId: objectId,
  department: requiredText(100),
  reason: requiredText(1000),
  priority: z.enum(PRIORITIES).default('NORMAL'),
  notes: text(1000).optional(),
});

const referralStatusSchema = z.object({
  status: z.enum(REFERRAL_STATUSES),
  note: text(500).optional(),
});

module.exports = { createReferralSchema, referralStatusSchema };
