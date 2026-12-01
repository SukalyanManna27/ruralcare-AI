const { z, objectId, phone, requiredText, timeString } = require('./common');

// Admin creates staff accounts. PATIENT accounts are created through public registration.
const createUserSchema = z.object({
  name: requiredText(100),
  email: z.string().trim().email(),
  password: z.string().min(8, 'Use at least 8 characters').max(100),
  role: z.enum(['HEALTH_WORKER', 'DOCTOR', 'ADMIN']),
  phone: phone.optional(),
  facility: objectId.optional(),
  specialization: z.string().trim().max(100).optional(),
});

const updateUserSchema = z.object({
  name: requiredText(100).optional(),
  phone: phone.optional(),
  facility: objectId.nullable().optional(),
  specialization: z.string().trim().max(100).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(100).optional(), // admin password reset
});

const availabilitySchema = z.object({
  availability: z
    .array(
      z
        .object({
          dayOfWeek: z.number().int().min(0).max(6),
          startTime: timeString,
          endTime: timeString,
          slotMinutes: z.number().int().min(5).max(120).default(20),
        })
        .refine((slot) => slot.startTime < slot.endTime, { message: 'End time must be after start time' })
    )
    .max(21),
});

module.exports = { createUserSchema, updateUserSchema, availabilitySchema };
