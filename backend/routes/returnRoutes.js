const express = require('express');
const {
  recordReturn,
  listOverdue,
  listReturns,
} = require('../controllers/returnController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

const staffOnly = authorizeRoles('sports_manager', 'institution_admin');

router.use(protect);

// Static segments must be declared before the :borrowRequestId parameter.
router.get('/overdue', listOverdue);
router.post('/:borrowRequestId', staffOnly, recordReturn);
router.get('/', listReturns);

module.exports = router;
