const express = require('express');
const c = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

const router = express.Router();
router.use(protect);

router.get('/doctor', authorize('DOCTOR'), c.doctorDashboard);
router.get('/healthworker', authorize('HEALTH_WORKER'), c.healthWorkerDashboard);
router.get('/patient', authorize('PATIENT'), c.patientDashboard);
router.get('/admin', authorize('ADMIN'), c.adminDashboard);
router.get('/audit-logs', authorize('ADMIN'), c.auditLogs);

module.exports = router;
