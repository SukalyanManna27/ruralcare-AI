import { Router } from 'express';
import { body } from 'express-validator';
import {
  createReferral,
  getReferral,
  listReferrals,
  updateReferralStatus,
} from '../controllers/referralController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { idParam, validate } from '../middleware/validation.js';
import { PRIORITIES, REFERRAL_STATUSES, ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const { HEALTH_WORKER, DOCTOR, ADMIN } = ROLES;

const createRules = [
  body('patientId').isMongoId().withMessage('Choose a patient'),
  body('consultationId').optional({ values: 'falsy' }).isMongoId(),
  body('referringFacility').optional({ values: 'falsy' }).isMongoId(),
  body('receivingFacility').isMongoId().withMessage('Choose a receiving facility'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('reason').trim().notEmpty().isLength({ max: 1000 }).withMessage('Reason is required (max 1000 characters)'),
  body('priority').optional().isIn(PRIORITIES).withMessage(`priority must be one of ${PRIORITIES.join(', ')}`),
  body('notes').optional().trim().isLength({ max: 2000 }),
];

const statusRules = [
  body('status').isIn(REFERRAL_STATUSES).withMessage(`status must be one of ${REFERRAL_STATUSES.join(', ')}`),
  body('note').optional().trim().isLength({ max: 500 }),
];

router.post('/', allowRoles(DOCTOR, HEALTH_WORKER), createRules, validate, createReferral);
router.get('/', listReferrals);
router.get('/:id', idParam(), validate, getReferral);
router.patch('/:id/status', allowRoles(DOCTOR, HEALTH_WORKER, ADMIN), idParam(), statusRules, validate, updateReferralStatus);

export default router;
