const express = require('express');
const c = require('../controllers/appointmentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const { validateBody } = require('../middleware/validation');
const { createAppointmentSchema, updateAppointmentSchema } = require('../validators/appointmentValidators');

const router = express.Router();
router.use(protect);

router.get('/slots', c.listSlots);
router.post('/', authorize('PATIENT', 'HEALTH_WORKER', 'DOCTOR'), validateBody(createAppointmentSchema), c.createAppointment);
router.get('/', c.listAppointments);
router.patch('/:id', validateBody(updateAppointmentSchema), c.updateAppointment);

module.exports = router;
