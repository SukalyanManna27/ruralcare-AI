import { Router } from 'express';
import { body } from 'express-validator';
import {
  addMedicalRecord,
  createPatient,
  createPatientAccount,
  getMyPatient,
  getPatient,
  getPatientHistory,
  listPatients,
  updatePatient,
} from '../controllers/patientController.js';
import { listForPatient } from '../controllers/consultationController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { loadPatientWithAccess } from '../middleware/patientAccess.js';
import { idParam, validate } from '../middleware/validation.js';
import { GENDERS, RECORD_TYPES, ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const { PATIENT, HEALTH_WORKER, DOCTOR, ADMIN } = ROLES;

// When creating, name/dateOfBirth/gender are required. When editing, every field is optional.
const patientRules = (isCreate) => {
  const required = (chain) => (isCreate ? chain : chain.optional());
  return [
    required(body('name').trim().notEmpty().withMessage('Name is required')),
    required(
      body('dateOfBirth')
        .isISO8601()
        .withMessage('A valid date of birth is required')
        .bail()
        .custom((value) => new Date(value) <= new Date())
        .withMessage('Date of birth cannot be in the future')
    ),
    required(body('gender').isIn(GENDERS).withMessage(`Gender must be one of ${GENDERS.join(', ')}`)),
    body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Invalid phone number'),
    body('allergies').optional().isArray().withMessage('allergies must be a list'),
    body('currentMedications').optional().isArray().withMessage('currentMedications must be a list'),
  ];
};

const recordRules = [
  body('recordType').isIn(RECORD_TYPES).withMessage(`recordType must be one of ${RECORD_TYPES.join(', ')}`),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('recordDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid date'),
];

const accountRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

// "/me" must come before "/:id", otherwise Express would treat "me" as an id.
router.get('/me', allowRoles(PATIENT), getMyPatient);

router.post('/', allowRoles(HEALTH_WORKER, ADMIN), patientRules(true), validate, createPatient);
router.get('/', allowRoles(HEALTH_WORKER, DOCTOR, ADMIN), listPatients);

router.get('/:id', idParam(), validate, loadPatientWithAccess, getPatient);
router.put('/:id', allowRoles(HEALTH_WORKER, DOCTOR, ADMIN), idParam(), patientRules(false), validate, loadPatientWithAccess, updatePatient);

router.get('/:id/history', idParam(), validate, loadPatientWithAccess, getPatientHistory);
router.get('/:id/consultations', idParam(), validate, loadPatientWithAccess, listForPatient);

router.post('/:id/records', allowRoles(HEALTH_WORKER, DOCTOR), idParam(), recordRules, validate, loadPatientWithAccess, addMedicalRecord);
router.post('/:id/account', allowRoles(HEALTH_WORKER, ADMIN), idParam(), accountRules, validate, loadPatientWithAccess, createPatientAccount);

export default router;
