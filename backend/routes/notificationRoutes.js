const express = require('express');
const {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController');
const protect = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', listNotifications);
// Static segment before the :id parameter route.
router.post('/read-all', markAllNotificationsRead);
router.post('/:id/read', markNotificationRead);

module.exports = router;
