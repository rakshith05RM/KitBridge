const express = require('express');
const {
  listEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} = require('../controllers/equipmentController');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const router = express.Router();

const stafferOnly = authorizeRoles('sports_manager', 'institution_admin');

router.use(protect);

router.get('/', listEquipment);
router.get('/:id', getEquipment);
router.post('/', stafferOnly, createEquipment);
router.put('/:id', stafferOnly, updateEquipment);
router.delete('/:id', stafferOnly, deleteEquipment);

module.exports = router;
