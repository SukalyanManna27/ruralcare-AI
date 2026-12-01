const { z, text, requiredText } = require('./common');
const { FACILITY_TYPES } = require('../utils/constants');

const facilitySchema = z.object({
  name: requiredText(150),
  type: z.enum(FACILITY_TYPES),
  location: z.object({
    village: text(100).optional(),
    district: requiredText(100),
    state: requiredText(100),
    address: text(300).optional(),
  }),
  departments: z.array(requiredText(100)).max(40).default([]),
  services: z.array(requiredText(100)).max(40).default([]),
  contact: z
    .object({ phone: text(20).optional(), email: z.string().trim().email().optional().or(z.literal('')) })
    .optional(),
  isActive: z.boolean().optional(),
});

module.exports = { facilitySchema };
