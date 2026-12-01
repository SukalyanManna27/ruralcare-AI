const express = require('express');
const c = require('../controllers/facilityController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { facilitySchema } = require('../validators/facilityValidators');

const router = express.Router();
router.use(protect);

router.get('/', authorize('DOCTOR', 'HEALTH_WORKER', 'ADMIN'), c.listFacilities);
router.get('/:id', authorize('DOCTOR', 'HEALTH_WORKER', 'ADMIN'), c.getFacility);
router.post('/', authorize('ADMIN'), validateBody(facilitySchema), c.createFacility);
router.put('/:id', authorize('ADMIN'), validateBody(facilitySchema), c.updateFacility);

module.exports = router;
