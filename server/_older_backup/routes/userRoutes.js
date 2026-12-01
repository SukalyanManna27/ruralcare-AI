import { Router } from 'express';
import { body } from 'express-validator';
import { createUser, directory, listUsers, updateUser } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { idParam, validate } from '../middleware/validation.js';
import { ROLES, STAFF_ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const createRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(STAFF_ROLES).withMessage(`Role must be one of ${STAFF_ROLES.join(', ')}`),
  body('facility').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid facility'),
  body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Invalid phone number'),
];

const updateRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('facility').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid facility'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  body('password').optional({ values: 'falsy' }).isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

// Staff can load the dropdown list of doctors / health workers.
router.get('/directory', allowRoles(ROLES.DOCTOR, ROLES.HEALTH_WORKER, ROLES.ADMIN), directory);

// Everything below is admin only.
router.get('/', allowRoles(ROLES.ADMIN), listUsers);
router.post('/', allowRoles(ROLES.ADMIN), createRules, validate, createUser);
router.put('/:id', allowRoles(ROLES.ADMIN), idParam(), updateRules, validate, updateUser);

export default router;
