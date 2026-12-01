const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like YYYY-MM-DD');
const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must look like HH:MM');
const phone = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s-]{6,15}$/, 'Enter a valid phone number');

// Short text with sensible length limits so nobody can store megabytes in a field.
const text = (max = 500) => z.string().trim().max(max);
const requiredText = (max = 500) => z.string().trim().min(1, 'Required').max(max);

module.exports = { z, objectId, dateString, timeString, phone, text, requiredText };
