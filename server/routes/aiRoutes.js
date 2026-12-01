const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { aiConsultationSchema, aiExtractSchema } = require('../validators/aiValidators');

const router = express.Router();
router.use(protect);
// AI calls cost money, so each IP is limited to 40 per 15 minutes.
router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, message: { message: 'Too many AI requests. Please wait a few minutes.' } }));

router.post('/assessment', authorize('HEALTH_WORKER', 'DOCTOR'), validateBody(aiConsultationSchema), c.assessment);
router.post('/patient-summary', authorize('HEALTH_WORKER', 'DOCTOR'), validateBody(aiConsultationSchema), c.patientSummary);
router.post('/extract', authorize('HEALTH_WORKER'), validateBody(aiExtractSchema), c.extract);

module.exports = router;
