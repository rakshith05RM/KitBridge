const mongoose = require('mongoose');
const BorrowRequest = require('../models/BorrowRequest');
const { issueStock } = require('../utils/inventory');
const {
  recordTransaction,
  createNotification,
} = require('./borrowController');

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ') || 'Validation failed',
      errors: messages,
    });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error('Issue error:', error.message);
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

// @desc    Issue equipment for an approved borrow request
// @route   POST /api/issues/:borrowRequestId
// @access  Private/SportsManager|InstitutionAdmin
const issueEquipment = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const borrowRequestId = req.params.borrowRequestId || req.params.id;
    const { quantity, dueDate } = req.body || {};

    const session = await mongoose.startSession();
    try {
      let issuedRequest = null;
      let issuedEquipmentName = '';

      await session.withTransaction(async () => {
        const request = await BorrowRequest.findOne({
          _id: borrowRequestId,
          institution: req.user.institutionId,
          status: 'approved',
        }).session(session);

        if (!request) {
          const error = new Error(
            'Approved borrow request not found in your institution'
          );
          error.statusCode = 404;
          throw error;
        }

        const issueQuantity =
          quantity === undefined || quantity === null
            ? request.quantity
            : Number(quantity);

        if (!Number.isInteger(issueQuantity) || issueQuantity < 1) {
          const error = new Error(
            'Issue quantity must be a positive whole number'
          );
          error.statusCode = 400;
          throw error;
        }

        if (issueQuantity > request.quantity) {
          const error = new Error(
            'Issue quantity cannot exceed the approved requested quantity'
          );
          error.statusCode = 400;
          throw error;
        }

        // Conditional atomic stock decrement (throws 400 on shortage,
        // aborting the transaction with no partial changes).
        const equipment = await issueStock(
          session,
          request.equipment,
          issueQuantity
        );
        issuedEquipmentName = equipment.name;

        const effectiveDueDate = dueDate
          ? new Date(dueDate)
          : request.dueDate || request.requestedDueDate || null;

        const updated = await BorrowRequest.findOneAndUpdate(
          {
            _id: request._id,
            institution: req.user.institutionId,
            status: 'approved',
          },
          {
            status: 'issued',
            issuedQuantity: issueQuantity,
            issuedBy: req.user._id,
            issuedAt: new Date(),
            dueDate: effectiveDueDate,
          },
          { new: true, session }
        );

        if (!updated) {
          const error = new Error(
            'Borrow request is no longer approved'
          );
          error.statusCode = 409;
          throw error;
        }

        await recordTransaction(
          {
            type: 'issued',
            institution: updated.institution,
            actor: req.user._id,
            student: updated.student,
            equipment: updated.equipment,
            borrowRequest: updated._id,
            quantity: issueQuantity,
            dueDate: effectiveDueDate,
          },
          session
        );

        issuedRequest = updated;
      });

      await createNotification({
        userId: issuedRequest.student,
        institutionId: issuedRequest.institution,
        type: 'issued',
        title: 'Equipment issued',
        message: `${issuedRequest.issuedQuantity} x ${issuedEquipmentName} issued to you`,
        borrowRequestId: issuedRequest._id,
        equipmentId: issuedRequest.equipment,
      }).catch(() => {});

      const populated = await BorrowRequest.findById(issuedRequest._id)
        .populate('equipment', 'name category availableQuantity totalQuantity')
        .populate('student', 'name email')
        .populate('issuedBy', 'name email');

      return res.status(200).json({ success: true, borrowRequest: populated });
    } finally {
      await session.endSession();
    }
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  issueEquipment,
};
