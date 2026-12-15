const BorrowRequest = require('../models/BorrowRequest');
const Equipment = require('../models/Equipment');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const User = require('../models/User');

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

  console.error('Borrow request error:', error.message);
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

const populate = (query) =>
  query
    .populate('equipment', 'name category availableQuantity totalQuantity')
    .populate('student', 'name email')
    .populate('decidedBy', 'name email')
    .populate('issuedBy', 'name email');

// Append a ledger entry. Accepts an optional Mongoose session so
// transactional flows (issue/return) can write history atomically.
const recordTransaction = async (data, session = null) =>
  Transaction.create([data], session ? { session } : undefined).then(
    (docs) => docs[0]
  );

// Best-effort in-app notification. Notification delivery must never fail
// the action the user actually requested, so callers catch errors.
const createNotification = async ({
  userId,
  institutionId,
  type,
  title,
  message,
  borrowRequestId = null,
  equipmentId = null,
}) => {
  await Notification.create({
    user: userId,
    institution: institutionId,
    type,
    title,
    message,
    borrowRequest: borrowRequestId,
    equipment: equipmentId,
  });
};

// @desc    Submit a borrow request (student)
// @route   POST /api/borrow-requests
// @access  Private/Student
const createBorrowRequest = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const { equipmentId, equipment, quantity, purpose, requestedDueDate } =
      req.body || {};
    const targetEquipmentId = equipmentId || equipment;

    if (!targetEquipmentId) {
      return res.status(400).json({
        success: false,
        message: 'Please choose equipment to borrow',
      });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a positive whole number',
      });
    }

    // Equipment must belong to the student's own institution. Stock is
    // committed at issue time, not now, so availability is checked then.
    const equipmentDoc = await Equipment.findOne({
      _id: targetEquipmentId,
      institution: req.user.institutionId,
    });
    if (!equipmentDoc) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found in your institution',
      });
    }

    const borrowRequest = await BorrowRequest.create({
      student: req.user._id,
      equipment: equipmentDoc._id,
      institution: req.user.institutionId,
      quantity: qty,
      purpose: typeof purpose === 'string' ? purpose : '',
      requestedDueDate: requestedDueDate ? new Date(requestedDueDate) : null,
      status: 'pending',
    });

    await recordTransaction({
      type: 'requested',
      institution: req.user.institutionId,
      actor: req.user._id,
      student: req.user._id,
      equipment: equipmentDoc._id,
      borrowRequest: borrowRequest._id,
      quantity: qty,
      note: borrowRequest.purpose,
      dueDate: borrowRequest.requestedDueDate,
    });

    const managers = await User.find({
      institutionId: req.user.institutionId,
      role: { $in: ['sports_manager', 'institution_admin'] },
    }).select('_id');

    await Promise.all(
      managers.map((manager) =>
        createNotification({
          userId: manager._id,
          institutionId: req.user.institutionId,
          type: 'request_submitted',
          title: 'New borrow request',
          message: `${req.user.name} requested ${qty} x ${equipmentDoc.name}`,
          borrowRequestId: borrowRequest._id,
          equipmentId: equipmentDoc._id,
        }).catch(() => {})
      )
    );

    const populated = await populate(BorrowRequest.findById(borrowRequest._id));

    return res.status(201).json({ success: true, borrowRequest: populated });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    List my borrow requests (student)
// @route   GET /api/borrow-requests/me
// @access  Private/Student
const listMyBorrowRequests = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const filter = { student: req.user._id };
    if (req.query.status) filter.status = String(req.query.status);

    const requests = await populate(
      BorrowRequest.find(filter).sort({ createdAt: -1 })
    );

    return res.status(200).json({ success: true, borrowRequests: requests });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Cancel a still-pending borrow request (student)
// @route   POST /api/borrow-requests/:id/cancel
// @access  Private/Student
const cancelBorrowRequest = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const updated = await BorrowRequest.findOneAndUpdate(
      { _id: req.params.id, student: req.user._id, status: 'pending' },
      { status: 'cancelled' },
      { new: true }
    ).populate('equipment', 'name category');

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Pending borrow request not found',
      });
    }

    await recordTransaction({
      type: 'cancelled',
      institution: updated.institution,
      actor: req.user._id,
      student: req.user._id,
      equipment: updated.equipment && updated.equipment._id,
      borrowRequest: updated._id,
      quantity: updated.quantity,
    });

    return res.status(200).json({ success: true, borrowRequest: updated });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    List pending requests for the caller's institution (staff)
// @route   GET /api/borrow-requests/pending
// @access  Private/SportsManager|InstitutionAdmin
const listPendingRequests = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const requests = await populate(
      BorrowRequest.find({
        institution: req.user.institutionId,
        status: 'pending',
      }).sort({ createdAt: 1 })
    );

    return res.status(200).json({ success: true, borrowRequests: requests });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Approve or reject a pending request (staff)
// @route   POST /api/borrow-requests/:id/decide
// @access  Private/SportsManager|InstitutionAdmin
const decideBorrowRequest = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const { decision, dueDate, note } = req.body || {};
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be "approved" or "rejected"',
      });
    }

    const update = {
      status: decision,
      decidedBy: req.user._id,
      decidedAt: new Date(),
      decisionNote: typeof note === 'string' ? note : '',
    };
    if (decision === 'approved' && dueDate) {
      update.dueDate = new Date(dueDate);
      update.requestedDueDate = new Date(dueDate);
    }

    // Conditional transition: only a still-pending request in the
    // caller's institution can be decided, exactly once.
    const updated = await BorrowRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        institution: req.user.institutionId,
        status: 'pending',
      },
      update,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Pending borrow request not found in your institution',
      });
    }

    await recordTransaction({
      type: decision,
      institution: updated.institution,
      actor: req.user._id,
      student: updated.student,
      equipment: updated.equipment,
      borrowRequest: updated._id,
      quantity: updated.quantity,
      note: update.decisionNote,
      dueDate: updated.dueDate || updated.requestedDueDate,
    });

    await createNotification({
      userId: updated.student,
      institutionId: updated.institution,
      type: decision === 'approved' ? 'request_approved' : 'request_rejected',
      title: decision === 'approved' ? 'Request approved' : 'Request rejected',
      message:
        decision === 'approved'
          ? 'Your borrow request has been approved'
          : `Your borrow request was rejected${update.decisionNote ? `: ${update.decisionNote}` : ''}`,
      borrowRequestId: updated._id,
      equipmentId: updated.equipment,
    }).catch(() => {});

    const populated = await populate(BorrowRequest.findById(updated._id));

    return res.status(200).json({ success: true, borrowRequest: populated });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    List approved requests awaiting issue (staff)
// @route   GET /api/borrow-requests/approved
// @access  Private/SportsManager|InstitutionAdmin
const listApprovedRequests = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const requests = await populate(
      BorrowRequest.find({
        institution: req.user.institutionId,
        status: 'approved',
      }).sort({ decidedAt: 1 })
    );

    return res.status(200).json({ success: true, borrowRequests: requests });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  createBorrowRequest,
  listMyBorrowRequests,
  cancelBorrowRequest,
  listPendingRequests,
  listApprovedRequests,
  decideBorrowRequest,
  // Shared helpers for the issue/return controllers.
  recordTransaction,
  createNotification,
};
