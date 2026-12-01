const { z, dateString, phone, requiredText } = require('./common');

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, 'Password is required'),
});

// Public registration creates PATIENT accounts only. The role is never read from the request.
const registerSchema = z.object({
  name: requiredText(100),
  email: z.string().trim().email(),
  password: z.string().min(8, 'Use at least 8 characters').max(100),
  phone: phone.optional(),
  dateOfBirth: dateString,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  // Optional: the code the health worker gave the patient, to link to an existing record.
  patientCode: z.string().trim().max(20).optional(),
});

module.exports = { loginSchema, registerSchema };
