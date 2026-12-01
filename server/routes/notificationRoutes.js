const express = require('express');
const c = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', c.listNotifications);
router.patch('/read-all', c.markAllRead); // must come before '/:id/read'
router.patch('/:id/read', c.markRead);

module.exports = router;
