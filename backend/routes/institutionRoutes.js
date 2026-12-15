const express = require('express');
const {
  listInstitutions,
  getMyInstitution,
  updateMyInstitution,
} = require('../controllers/institutionController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

router.get('/', listInstitutions);
router.get('/me', protect, getMyInstitution);
router.put(
  '/me',
  protect,
  authorizeRoles('institution_admin'),
  updateMyInstitution
);

module.exports = router;
