import { Router } from 'express';
import { body } from 'express-validator';
import {
  createConsultation,
  getConsultation,
  getQueue,
  listConsultations,
  recordDecision,
  reviewAiAssessment,
  updateClinicalNotes,
  updateConsultation,
} from '../controllers/consultationController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { idParam, validate } from '../middleware/validation.js';
import { DOCTOR_DECISIONS, ROLES, VITAL_LIMITS } from '../utils/constants.js';

const router = Router();
router.use(protect);

const { HEALTH_WORKER, DOCTOR, ADMIN, PATIENT } = ROLES;

// One rule per vital, built from the limits in constants.js.
const vitalRules = Object.entries(VITAL_LIMITS).map(([key, { min, max, label }]) =>
  body(`vitals.${key}`)
    .optional({ values: 'null' })
    .isFloat({ min, max })
    .withMessage(`${label} must be a number between ${min} and ${max}`)
    .toFloat()
);

const bloodPressureRule = body('vitals').custom((vitals = {}) => {
  if (vitals.systolic != null && vitals.diastolic != null && vitals.diastolic >= vitals.systolic) {
    throw new Error('Diastolic BP must be lower than systolic BP');
  }
  return true;
});

const intakeRules = [
  body('symptoms').optional().isArray().withMessage('symptoms must be a list'),
  body('symptoms.*').isString().trim().notEmpty().isLength({ max: 80 }),
  body('symptomNotes').optional().trim().isLength({ max: 1000 }),
  body('symptomDuration').optional().trim().isLength({ max: 100 }),
  body('relevantHistory').optional().isArray(),
  ...vitalRules,
  bloodPressureRule,
];

const createRules = [
  body('patientId').isMongoId().withMessage('Choose a patient'),
  body('doctorId').isMongoId().withMessage('Choose a doctor'),
  ...intakeRules,
  body().custom((value) => {
    const hasSymptoms = Array.isArray(value.symptoms) && value.symptoms.length > 0;
    if (!hasSymptoms && !value.symptomNotes?.trim()) {
      throw new Error('Add at least one symptom or a description');
    }
    return true;
  }),
];

const decisionRules = [
  body('decision').isIn(DOCTOR_DECISIONS).withMessage(`decision must be one of ${DOCTOR_DECISIONS.join(', ')}`),
  body('notes').optional().trim().isLength({ max: 2000 }),
  body('clinicalNotes').optional().trim().isLength({ max: 5000 }),
];

// Fixed paths first, then "/:id" paths.
router.get('/queue', allowRoles(DOCTOR, HEALTH_WORKER, ADMIN), getQueue);
router.get('/', allowRoles(DOCTOR, HEALTH_WORKER, ADMIN), listConsultations);
router.post('/', allowRoles(HEALTH_WORKER), createRules, validate, createConsultation);

router.get('/:id', idParam(), validate, getConsultation);
router.patch('/:id', allowRoles(HEALTH_WORKER, DOCTOR), idParam(), intakeRules, validate, updateConsultation);
router.patch(
  '/:id/clinical',
  allowRoles(DOCTOR),
  idParam(),
  body('clinicalNotes').trim().notEmpty().isLength({ max: 5000 }).withMessage('Clinical notes are required'),
  validate,
  updateClinicalNotes
);
router.put('/:id/decision', allowRoles(DOCTOR), idParam(), decisionRules, validate, recordDecision);
router.patch('/:id/ai-review', allowRoles(HEALTH_WORKER, DOCTOR), idParam(), validate, reviewAiAssessment);

export default router;
