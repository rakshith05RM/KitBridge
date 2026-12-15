const express = require('express');
const {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

// Institution-admin user management. Every handler scopes queries by the
// authenticated admin's institutionId (trusted req.user).
router.use(protect, authorizeRoles('institution_admin'));

router.get('/', listUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
