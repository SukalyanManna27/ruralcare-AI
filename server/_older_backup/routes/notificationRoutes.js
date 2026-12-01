import { Router } from 'express';
import { listNotifications, markAllRead, markRead } from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';
import { idParam, validate } from '../middleware/validation.js';

const router = Router();
router.use(protect);

router.get('/', listNotifications);
router.patch('/read-all', markAllRead); // before "/:id/read"
router.patch('/:id/read', idParam(), validate, markRead);

export default router;
