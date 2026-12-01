const { z, objectId, text, requiredText } = require('./common');
const { PRIORITIES, DOCTOR_DECISIONS } = require('../utils/constants');

// "Obviously invalid" limits only. These catch typing mistakes (e.g. 980 instead of 98.0).
// They are NOT clinical thresholds, and the app never diagnoses from these numbers.
const range = (min, max, label) =>
  z.number({ invalid_type_error: `${label} must be a number` }).min(min, `${label} looks too low`).max(max, `${label} looks too high`);

const vitalsSchema = z
  .object({
    temperature: range(90, 110, 'Temperature (°F)').optional(),
    systolic: range(50, 260, 'Systolic pressure').optional(),
    diastolic: range(30, 160, 'Diastolic pressure').optional(),
    heartRate: range(20, 250, 'Heart rate').optional(),
    spo2: range(50, 100, 'SpO2').optional(),
    respiratoryRate: range(4, 80, 'Respiratory rate').optional(),
    weight: range(1, 300, 'Weight (kg)').optional(),
  })
  .refine((v) => (v.systolic === undefined || v.diastolic === undefined) || v.systolic > v.diastolic, {
    message: 'Systolic pressure must be higher than diastolic',
    path: ['systolic'],
  })
  .refine((v) => (v.systolic === undefined) === (v.diastolic === undefined), {
    message: 'Enter both systolic and diastolic blood pressure',
    path: ['systolic'],
  });

const consultationFields = {
  symptoms: z.array(requiredText(80)).max(20),
  symptomNotes: text(1000).optional(),
  duration: text(50).optional(),
  vitals: vitalsSchema.optional(),
};

const createConsultationSchema = z
  .object({ patientId: objectId, ...consultationFields })
  .refine((data) => data.symptoms.length > 0 || (data.symptomNotes && data.symptomNotes.length > 0), {
    message: 'Add at least one symptom or a description',
    path: ['symptoms'],
  });

const updateConsultationSchema = z
  .object(consultationFields)
  .refine((data) => data.symptoms.length > 0 || (data.symptomNotes && data.symptomNotes.length > 0), {
    message: 'Add at least one symptom or a description',
    path: ['symptoms'],
  });

// Health worker reviews the AI result (if any) and chooses the queue priority themselves.
const sendToDoctorSchema = z.object({
  doctorId: objectId,
  queuePriority: z.enum(PRIORITIES).default('NORMAL'),
});

const doctorDecisionSchema = z.object({
  clinicalNotes: requiredText(3000),
  decision: z.enum(DOCTOR_DECISIONS),
  decisionNotes: text(1000).optional(),
});

module.exports = {
  vitalsSchema,
  createConsultationSchema,
  updateConsultationSchema,
  sendToDoctorSchema,
  doctorDecisionSchema,
};
