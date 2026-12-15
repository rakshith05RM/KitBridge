const mongoose = require('mongoose');
const BorrowRequest = require('../models/BorrowRequest');
const ReturnRecord = require('../models/ReturnRecord');
const { returnStock } = require('../utils/inventory');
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

  console.error('Return error:', error.message);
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

const toNonNegativeInt = (value) => {
  const num = Number(value ?? 0);
  return Number.isInteger(num) && num >= 0 ? num : null;
};

// @desc    Record a return (good/damaged/lost, partial allowed)
// @route   POST /api/returns/:borrowRequestId
// @access  Private/SportsManager|InstitutionAdmin
const recordReturn = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const borrowRequestId = req.params.borrowRequestId || req.params.id;
    const body = req.body || {};
    const good = toNonNegativeInt(body.goodQuantity ?? body.good);
    const damaged = toNonNegativeInt(body.damagedQuantity ?? body.damaged);
    const lost = toNonNegativeInt(body.lostQuantity ?? body.lost);

    if (good === null || damaged === null || lost === null) {
      return res.status(400).json({
        success: false,
        message: 'Return quantities must be non-negative whole numbers',
      });
    }

    const totalReturnedNow = good + damaged + lost;
    if (totalReturnedNow < 1) {
      return res.status(400).json({
        success: false,
        message: 'A return must include at least 1 unit',
      });
    }

    const session = await mongoose.startSession();
    try {
      let updatedRequest = null;
      let createdReturn = null;

      await session.withTransaction(async () => {
        const request = await BorrowRequest.findOne({
          _id: borrowRequestId,
          institution: req.user.institutionId,
          status: { $in: ['issued', 'partially_returned'] },
        }).session(session);

        if (!request) {
          const error = new Error(
            'Issued borrow request not found in your institution'
          );
          error.statusCode = 404;
          throw error;
        }

        const outstanding =
          (request.issuedQuantity || 0) - (request.returnedQuantity || 0);

        if (totalReturnedNow > outstanding) {
          const error = new Error(
            `Return quantity (${totalReturnedNow}) exceeds outstanding quantity (${outstanding})`
          );
          error.statusCode = 400;
          throw error;
        }

        const [record] = await ReturnRecord.create(
          [
            {
              borrowRequest: request._id,
              equipment: request.equipment,
              institution: request.institution,
              student: request.student,
              receivedBy: req.user._id,
              goodQuantity: good,
              damagedQuantity: damaged,
              lostQuantity: lost,
              conditionNote:
                typeof body.conditionNote === 'string'
                  ? body.conditionNote
                  : '',
              returnedAt: new Date(),
            },
          ],
          { session }
        );
        createdReturn = record;

        // Good units return to available; damaged/lost are written off
        // (damagedQuantity/lostQuantity), condition only — no money.
        await returnStock(session, request.equipment, { good, damaged, lost });

        const newReturnedQuantity =
          (request.returnedQuantity || 0) + totalReturnedNow;
        const nextStatus =
          newReturnedQuantity >= (request.issuedQuantity || 0)
            ? 'returned'
            : 'partially_returned';

        const updated = await BorrowRequest.findOneAndUpdate(
          {
            _id: request._id,
            institution: req.user.institutionId,
            status: { $in: ['issued', 'partially_returned'] },
          },
          {
            status: nextStatus,
            returnedQuantity: newReturnedQuantity,
          },
          { new: true, session }
        );

        if (!updated) {
          const error = new Error('Borrow request is no longer outstanding');
          error.statusCode = 409;
          throw error;
        }

        updatedRequest = updated;

        await recordTransaction(
          {
            type: 'returned',
            institution: updated.institution,
            actor: req.user._id,
            student: updated.student,
            equipment: updated.equipment,
            borrowRequest: updated._id,
            returnRecord: createdReturn._id,
            quantity: totalReturnedNow,
            goodQuantity: good,
            damagedQuantity: damaged,
            lostQuantity: lost,
            note: createdReturn.conditionNote,
          },
          session
        );

        if (damaged > 0) {
          await recordTransaction(
            {
              type: 'damaged',
              institution: updated.institution,
              actor: req.user._id,
              student: updated.student,
              equipment: updated.equipment,
              borrowRequest: updated._id,
              returnRecord: createdReturn._id,
              quantity: damaged,
              note: createdReturn.conditionNote,
            },
            session
          );
        }

        if (lost > 0) {
          await recordTransaction(
            {
              type: 'lost',
              institution: updated.institution,
              actor: req.user._id,
              student: updated.student,
              equipment: updated.equipment,
              borrowRequest: updated._id,
              returnRecord: createdReturn._id,
              quantity: lost,
              note: createdReturn.conditionNote,
            },
            session
          );
        }
      });

      await createNotification({
        userId: updatedRequest.student,
        institutionId: updatedRequest.institution,
        type: 'returned',
        title: 'Return recorded',
        message: `Return received: ${good} good, ${damaged} damaged, ${lost} lost`,
        borrowRequestId: updatedRequest._id,
        equipmentId: updatedRequest.equipment,
      }).catch(() => {});

      const populatedRequest = await BorrowRequest.findById(updatedRequest._id)
        .populate('equipment', 'name category availableQuantity totalQuantity')
        .populate('student', 'name email');

      return res.status(201).json({
        success: true,
        returnRecord: createdReturn,
        borrowRequest: populatedRequest,
      });
    } finally {
      await session.endSession();
    }
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    List overdue issued items
// @route   GET /api/returns/overdue
// @access  Private (staff: institution-wide; student: own items only)
const listOverdue = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const isStaff = ['sports_manager', 'institution_admin'].includes(
      req.user.role
    );

    const filter = {
      institution: req.user.institutionId,
      status: { $in: ['issued', 'partially_returned'] },
      dueDate: { $ne: null, $lt: new Date() },
    };

    if (!isStaff) {
      filter.student = req.user._id;
    }

    const requests = await BorrowRequest.find(filter)
      .populate('equipment', 'name category availableQuantity totalQuantity')
      .populate('student', 'name email')
      .sort({ dueDate: 1 });

    const overdue = requests
      .map((request) => request.toJSON())
      .filter((request) => (request.outstandingQuantity || 0) > 0);

    return res.status(200).json({
      success: true,
      overdue,
      count: overdue.length,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    List returns in the caller's institution (or own, for students)
// @route   GET /api/returns
// @access  Private
const listReturns = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const isStaff = ['sports_manager', 'institution_admin'].includes(
      req.user.role
    );

    const filter = { institution: req.user.institutionId };
    if (!isStaff) {
      filter.student = req.user._id;
    }
    if (req.query.borrowRequestId) {
      filter.borrowRequest = req.query.borrowRequestId;
    }

    const returns = await ReturnRecord.find(filter)
      .populate('equipment', 'name category')
      .populate('student', 'name email')
      .populate('receivedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, returns });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  recordReturn,
  listOverdue,
  listReturns,
};
