import { Router } from 'express';
import { getAuditLogs, getStats } from '../controllers/adminController.js';
import { protect } from '../middleware/auth.js';
import { allowRoles } from '../middleware/roleCheck.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect, allowRoles(ROLES.ADMIN));

router.get('/stats', getStats);
router.get('/audit-logs', getAuditLogs);

export default router;
