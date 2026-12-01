const express = require('express');
const c = require('../controllers/patientController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { createPatientSchema, updatePatientSchema, medicalRecordSchema } = require('../validators/patientValidators');

const router = express.Router();
router.use(protect);

router.post('/', authorize('HEALTH_WORKER'), validateBody(createPatientSchema), c.createPatient);
router.get('/', authorize('HEALTH_WORKER', 'DOCTOR'), c.listPatients);
router.get('/:id', authorize('HEALTH_WORKER', 'DOCTOR', 'PATIENT'), c.getPatient);
router.put('/:id', authorize('HEALTH_WORKER'), validateBody(updatePatientSchema), c.updatePatient);
router.post('/:id/medical-records', authorize('HEALTH_WORKER', 'DOCTOR'), validateBody(medicalRecordSchema), c.addMedicalRecord);
router.get('/:id/consultations', authorize('HEALTH_WORKER', 'DOCTOR', 'PATIENT'), c.listPatientConsultations);

module.exports = router;
