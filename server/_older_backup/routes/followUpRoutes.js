import { Router } from 'express';
import { body } from 'express-validator';
import { createFollowUp, listFollowUps, updateFollowUp } from '../controllers/followUpController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { idParam, validate } from '../middleware/validation.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const { HEALTH_WORKER, DOCTOR, ADMIN } = ROLES;

const dateOnly = (chain) =>
  chain.matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must look like 2026-11-05').bail().isISO8601();

const createRules = [
  body('patientId').isMongoId().withMessage('Choose a patient'),
  body('consultationId').optional({ values: 'falsy' }).isMongoId(),
  dateOnly(body('followUpDate')),
  body('reason').trim().notEmpty().isLength({ max: 500 }).withMessage('Reason is required'),
  body('instructions').optional().trim().isLength({ max: 1000 }),
  body('assignedHealthWorker').isMongoId().withMessage('Choose a health worker'),
];

const updateRules = [
  body('status').optional().isIn(['PENDING', 'COMPLETED', 'MISSED']).withMessage('status must be COMPLETED or MISSED'),
  body('outcomeNotes').optional().trim().isLength({ max: 1000 }),
  dateOnly(body('followUpDate').optional({ values: 'falsy' })),
];

router.post('/', allowRoles(DOCTOR), createRules, validate, createFollowUp);
router.get('/', listFollowUps);
router.patch('/:id', allowRoles(HEALTH_WORKER, DOCTOR, ADMIN), idParam(), updateRules, validate, updateFollowUp);

export default router;
