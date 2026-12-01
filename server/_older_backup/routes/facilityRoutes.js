import { Router } from 'express';
import { body } from 'express-validator';
import {
  createFacility,
  getFacility,
  listFacilities,
  updateFacility,
} from '../controllers/facilityController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { idParam, validate } from '../middleware/validation.js';
import { FACILITY_TYPES, ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const facilityRules = (isCreate) => {
  const required = (chain) => (isCreate ? chain : chain.optional());
  return [
    required(body('name').trim().notEmpty().withMessage('Name is required')),
    required(body('type').isIn(FACILITY_TYPES).withMessage(`Type must be one of ${FACILITY_TYPES.join(', ')}`)),
    required(body('departments').isArray({ min: 1 }).withMessage('Add at least one department')),
    body('departments.*').optional().isString().trim().notEmpty(),
    body('services').optional().isArray(),
    body('contact.email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid contact email'),
  ];
};

router.get('/', listFacilities);
router.get('/:id', idParam(), validate, getFacility);
router.post('/', allowRoles(ROLES.ADMIN), facilityRules(true), validate, createFacility);
router.put('/:id', allowRoles(ROLES.ADMIN), idParam(), facilityRules(false), validate, updateFacility);

export default router;
