const express = require('express');
const {
  createBorrowRequest,
  listMyBorrowRequests,
  cancelBorrowRequest,
  listPendingRequests,
  listApprovedRequests,
  decideBorrowRequest,
} = require('../controllers/borrowController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

const studentOnly = authorizeRoles('student');
const staffOnly = authorizeRoles('sports_manager', 'institution_admin');

router.use(protect);

router.post('/', studentOnly, createBorrowRequest);
router.get('/me', studentOnly, listMyBorrowRequests);
router.post('/:id/cancel', studentOnly, cancelBorrowRequest);
router.get('/pending', staffOnly, listPendingRequests);
router.get('/approved', staffOnly, listApprovedRequests);
router.post('/:id/decide', staffOnly, decideBorrowRequest);

module.exports = router;
