const express = require('express');
const { listHistory } = require('../controllers/historyController');
const protect = require('../middleware/auth');

const router = express.Router();

// GET /api/history — any authenticated role; scoping (own vs institution)
// is enforced inside the controller from trusted req.user data.
router.use(protect);
router.get('/', listHistory);

module.exports = router;
