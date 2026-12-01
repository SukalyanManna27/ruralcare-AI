const express = require('express');
const c = require('../controllers/consultationController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const v = require('../validators/consultationValidators');

const router = express.Router();
router.use(protect);

router.post('/', authorize('HEALTH_WORKER'), validateBody(v.createConsultationSchema), c.createConsultation);
router.get('/', authorize('HEALTH_WORKER', 'DOCTOR'), c.listConsultations);
router.get('/:id', authorize('HEALTH_WORKER', 'DOCTOR', 'PATIENT'), c.getConsultation);
router.put('/:id', authorize('HEALTH_WORKER'), validateBody(v.updateConsultationSchema), c.updateConsultation);
router.post('/:id/send', authorize('HEALTH_WORKER'), validateBody(v.sendToDoctorSchema), c.sendToDoctor);
router.post('/:id/decision', authorize('DOCTOR'), validateBody(v.doctorDecisionSchema), c.recordDecision);

module.exports = router;
