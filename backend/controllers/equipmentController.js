const Equipment = require('../models/Equipment');
// BorrowRequest is required lazily inside deleteEquipment: the model is
// introduced in the borrow-requests phase, and a top-level require would
// keep the server from booting before it exists.

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ') || 'Validation failed',
      errors: messages,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'An equipment record with this name already exists',
    });
  }

  console.error('Equipment error:', error.message);
  return res.status(500).json({ success: false, message: 'Server error' });
};

const requireInstitution = (req, res) => {
  if (!req.user || !req.user.institutionId) {
    res.status(400).json({
      success: false,
      message: 'Your account is not linked to an institution',
    });
    return false;
  }
  return true;
};

const findOwnEquipment = async (req, id) => {
  if (!id) return null;
  return Equipment.findOne({ _id: id, institution: req.user.institutionId });
};

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const accountedQuantity = (equipment) =>
  (equipment.availableQuantity || 0) +
  (equipment.damagedQuantity || 0) +
  (equipment.lostQuantity || 0);

// @desc    Browse/search equipment in the caller's institution
// @route   GET /api/equipment?search=&category=&page=&limit=
// @access  Private (any authenticated role, own institution only)
const listEquipment = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const filter = { institution: req.user.institutionId };

    if (req.query.search) {
      const term = escapeRegex(String(req.query.search).trim());
      if (term) {
        filter.$or = [
          { name: { $regex: term, $options: 'i' } },
          { category: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
        ];
      }
    }

    if (req.query.category) {
      filter.category = String(req.query.category).trim();
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 50, 1),
      200
    );

    const [equipment, total] = await Promise.all([
      Equipment.find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Equipment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      equipment,
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Get one equipment item in the caller's institution
// @route   GET /api/equipment/:id
// @access  Private (any authenticated role, own institution only)
const getEquipment = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const equipment = await findOwnEquipment(req, req.params.id);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found in your institution',
      });
    }

    return res.status(200).json({ success: true, equipment });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Create equipment in the caller's institution
// @route   POST /api/equipment
// @access  Private/SportsManager|InstitutionAdmin
const createEquipment = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const { name, category, description, condition, totalQuantity } =
      req.body || {};

    // Institution is always the creator's own (trusted req.user); any
    // client-supplied institution is ignored.
    const equipment = await Equipment.create({
      name,
      category,
      description,
      condition,
      institution: req.user.institutionId,
      totalQuantity,
      availableQuantity: totalQuantity,
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, equipment });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Update equipment in the caller's institution
// @route   PUT /api/equipment/:id
// @access  Private/SportsManager|InstitutionAdmin
const updateEquipment = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const equipment = await findOwnEquipment(req, req.params.id);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found in your institution',
      });
    }

    const { name, category, description, condition, totalQuantity } =
      req.body || {};

    if (name !== undefined) equipment.name = name;
    if (category !== undefined) equipment.category = category;
    if (description !== undefined) equipment.description = description;
    if (condition !== undefined) equipment.condition = condition;

    if (totalQuantity !== undefined) {
      const nextTotal = Number(totalQuantity);
      const accounted = accountedQuantity(equipment);
      // outstanding = total - available - damaged - lost
      const outstanding = equipment.totalQuantity - accounted;

      if (!Number.isInteger(nextTotal) || nextTotal < 0) {
        return res.status(400).json({
          success: false,
          message: 'Total quantity must be a non-negative whole number',
        });
      }

      if (nextTotal < accounted + outstanding) {
        return res.status(400).json({
          success: false,
          message:
            'Total quantity cannot be less than available + damaged + lost + currently issued quantities',
        });
      }

      const delta = nextTotal - equipment.totalQuantity;
      equipment.totalQuantity = nextTotal;
      equipment.availableQuantity = Math.max(
        equipment.availableQuantity + delta,
        0
      );
    }

    await equipment.save();

    return res.status(200).json({ success: true, equipment });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Delete equipment from the caller's institution
// @route   DELETE /api/equipment/:id
// @access  Private/SportsManager|InstitutionAdmin
const deleteEquipment = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const equipment = await findOwnEquipment(req, req.params.id);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found in your institution',
      });
    }

    const BorrowRequest = require('../models/BorrowRequest');
    const outstandingCount = await BorrowRequest.countDocuments({
      equipment: equipment._id,
      status: { $in: ['issued', 'partially_returned'] },
    });

    if (outstandingCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete equipment that currently has issued items outstanding',
      });
    }

    await equipment.deleteOne();

    return res.status(200).json({ success: true, equipmentId: equipment._id });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
};
