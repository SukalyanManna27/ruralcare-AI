const express = require('express');
const { listUsers, createUser, updateUser, updateAvailability, listStaff } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { createUserSchema, updateUserSchema, availabilitySchema } = require('../validators/userValidators');

const router = express.Router();
router.use(protect);

router.get('/staff', listStaff); // any logged-in user (dropdown lists; controller limits fields)
router.get('/', authorize('ADMIN'), listUsers);
router.post('/', authorize('ADMIN'), validateBody(createUserSchema), createUser);
router.put('/:id', authorize('ADMIN'), validateBody(updateUserSchema), updateUser);
router.put('/:id/availability', authorize('DOCTOR', 'ADMIN'), validateBody(availabilitySchema), updateAvailability);

module.exports = router;
