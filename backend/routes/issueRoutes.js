const express = require('express');
const { issueEquipment } = require('../controllers/issueController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

router.use(protect, authorizeRoles('sports_manager', 'institution_admin'));

// POST /api/issues/:borrowRequestId
router.post('/:borrowRequestId', issueEquipment);

module.exports = router;
