const express = require('express');
const {
  studentDashboard,
  sportsManagerDashboard,
  institutionAdminDashboard,
} = require('../controllers/dashboardController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

router.use(protect);

router.get('/student', authorizeRoles('student'), studentDashboard);
router.get(
  '/sports-manager',
  authorizeRoles('sports_manager', 'institution_admin'),
  sportsManagerDashboard
);
router.get(
  '/institution-admin',
  authorizeRoles('institution_admin'),
  institutionAdminDashboard
);

module.exports = router;
