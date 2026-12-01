import { Router } from 'express';
import { body } from 'express-validator';
import { getMe, login, register } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { GENDERS } from '../utils/constants.js';

const router = Router();

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('dateOfBirth')
    .isISO8601()
    .withMessage('A valid date of birth is required')
    .bail()
    .custom((value) => new Date(value) <= new Date())
    .withMessage('Date of birth cannot be in the future'),
  body('gender').isIn(GENDERS).withMessage(`Gender must be one of ${GENDERS.join(', ')}`),
  body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Invalid phone number'),
];

const loginRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.get('/me', protect, getMe);

export default router;
