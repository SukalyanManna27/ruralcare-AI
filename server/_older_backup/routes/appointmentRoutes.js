import { Router } from 'express';
import { body } from 'express-validator';
import {
  bookAppointment,
  createSlots,
  deleteSlot,
  listAppointments,
  listSlots,
  updateAppointment,
} from '../controllers/appointmentController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { idParam, validate } from '../middleware/validation.js';
import { APPOINTMENT_STATUSES, APPOINTMENT_TYPES, ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const { PATIENT, HEALTH_WORKER, DOCTOR, ADMIN } = ROLES;

const dateRule = body('date')
  .matches(/^\d{4}-\d{2}-\d{2}$/)
  .withMessage('date must look like 2026-11-05')
  .bail()
  .isISO8601()
  .withMessage('Invalid date');

const slotRules = [
  dateRule,
  body('times').isArray({ min: 1, max: 40 }).withMessage('Add at least one time'),
  body('times.*').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Times must look like 09:30'),
  body('doctorId').optional({ values: 'falsy' }).isMongoId(),
];

const bookRules = [
  body('slotId').isMongoId().withMessage('Choose a slot'),
  body('patientId').optional({ values: 'falsy' }).isMongoId(),
  body('referralId').optional({ values: 'falsy' }).isMongoId(),
  body('type').optional().isIn(APPOINTMENT_TYPES),
  body('notes').optional().trim().isLength({ max: 500 }),
];

const statusRules = [
  body('status').isIn(APPOINTMENT_STATUSES.filter((s) => s !== 'BOOKED')).withMessage('status must be COMPLETED, CANCELLED or MISSED'),
];

// Slots (fixed paths) before "/:id" paths.
router.post('/slots', allowRoles(DOCTOR, ADMIN), slotRules, validate, createSlots);
router.get('/slots', listSlots);
router.delete('/slots/:id', allowRoles(DOCTOR, ADMIN), idParam(), validate, deleteSlot);

router.post('/', allowRoles(PATIENT, HEALTH_WORKER, DOCTOR, ADMIN), bookRules, validate, bookAppointment);
router.get('/', listAppointments);
router.patch('/:id', idParam(), statusRules, validate, updateAppointment);

export default router;
