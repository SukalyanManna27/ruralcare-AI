const express = require('express');
const c = require('../controllers/followUpController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { createFollowUpSchema, updateFollowUpSchema } = require('../validators/followUpValidators');

const router = express.Router();
router.use(protect);

router.post('/', authorize('DOCTOR'), validateBody(createFollowUpSchema), c.createFollowUp);
router.get('/', c.listFollowUps);
router.patch('/:id', authorize('HEALTH_WORKER', 'DOCTOR', 'ADMIN'), validateBody(updateFollowUpSchema), c.updateFollowUp);

module.exports = router;
