import { Router } from 'express';
import { body } from 'express-validator';
import { createAssessment, createPatientSummary, extractFields } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { validate } from '../middleware/validation.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const { HEALTH_WORKER, DOCTOR } = ROLES;

router.post(
  '/assessment',
  allowRoles(HEALTH_WORKER, DOCTOR),
  body('consultationId').isMongoId().withMessage('consultationId is required'),
  validate,
  createAssessment
);

router.post(
  '/patient-summary',
  allowRoles(HEALTH_WORKER, DOCTOR),
  body('patientId').isMongoId().withMessage('patientId is required'),
  body('consultationId').optional({ values: 'falsy' }).isMongoId(),
  validate,
  createPatientSummary
);

router.post(
  '/extract',
  allowRoles(HEALTH_WORKER, DOCTOR),
  body('text').trim().notEmpty().isLength({ max: 1500 }).withMessage('text is required (max 1500 characters)'),
  body('language').optional({ values: 'falsy' }).isIn(['en', 'bn', 'hi', 'auto']),
  validate,
  extractFields
);

export default router;
