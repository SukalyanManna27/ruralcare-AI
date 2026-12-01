const express = require('express');
const c = require('../controllers/referralController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { createReferralSchema, referralStatusSchema } = require('../validators/referralValidators');

const router = express.Router();
router.use(protect);

router.post('/', authorize('DOCTOR', 'HEALTH_WORKER'), validateBody(createReferralSchema), c.createReferral);
router.get('/', c.listReferrals); // each role only gets the referrals it may see
router.get('/:id', c.getReferral);
router.patch('/:id/status', authorize('DOCTOR', 'HEALTH_WORKER', 'ADMIN'), validateBody(referralStatusSchema), c.updateReferralStatus);

module.exports = router;
