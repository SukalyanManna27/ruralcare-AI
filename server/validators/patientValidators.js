const { z, dateString, phone, text, requiredText } = require('./common');

const patientBase = z.object({
  name: requiredText(100),
  dateOfBirth: dateString,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  phone: phone.optional().or(z.literal('')),
  address: z
    .object({ village: text(100).optional(), district: text(100).optional(), state: text(100).optional() })
    .optional(),
  emergencyContact: z
    .object({ name: text(100).optional(), phone: text(20).optional(), relation: text(50).optional() })
    .optional(),
  bloodGroup: z.enum(['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  allergies: z.array(text(100)).max(30).optional(),
  currentMedications: z.array(text(100)).max(30).optional(),
});

const noFutureDate = (data) => new Date(data.dateOfBirth) <= new Date();

const createPatientSchema = patientBase.refine(noFutureDate, {
  message: 'Date of birth cannot be in the future',
  path: ['dateOfBirth'],
});
const updatePatientSchema = createPatientSchema;

const medicalRecordSchema = z.object({
  type: z.enum(['CONDITION', 'REPORT']),
  title: requiredText(150),
  description: text(1000).optional(),
  recordedDate: dateString.optional(),
});

module.exports = { createPatientSchema, updatePatientSchema, medicalRecordSchema };
