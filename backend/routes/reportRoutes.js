const express = require('express');
const {
  usageReport,
  availabilityReport,
  borrowingReport,
  overdueReport,
} = require('../controllers/reportController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

// Reports are staff-only; students receive 403 from authorizeRoles.
router.use(
  protect,
  authorizeRoles('sports_manager', 'institution_admin')
);

router.get('/usage', usageReport);
router.get('/availability', availabilityReport);
router.get('/borrowing', borrowingReport);
router.get('/overdue', overdueReport);

module.exports = router;
