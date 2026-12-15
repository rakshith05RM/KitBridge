const Transaction = require('../models/Transaction');

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ') || 'Validation failed',
      errors: messages,
    });
  }

  console.error('History error:', error.message);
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

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// @desc    Borrow/issue/return history from the transaction ledger
// @route   GET /api/history?type=&studentId=&from=&to=&page=&limit=
// @access  Private (student: own only; staff: institution-wide)
const listHistory = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const isStaff = ['sports_manager', 'institution_admin'].includes(
      req.user.role
    );

    const filter = { institution: req.user.institutionId };

    // Students can only ever see their own history, whatever they ask for.
    if (!isStaff) {
      filter.student = req.user._id;
    } else if (req.query.studentId) {
      filter.student = req.query.studentId;
    }

    if (req.query.type) {
      const types = String(req.query.type)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (types.length === 1) filter.type = types[0];
      else if (types.length > 1) filter.type = { $in: types };
    }

    const from = parseDate(req.query.from);
    const to = parseDate(req.query.to);
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = from;
      if (to) filter.createdAt.$lte = to;
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 50, 1),
      200
    );

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('actor', 'name email role')
        .populate('student', 'name email')
        .populate('equipment', 'name category')
        .populate('borrowRequest', 'status quantity issuedQuantity returnedQuantity dueDate')
        .populate('returnRecord', 'goodQuantity damagedQuantity lostQuantity conditionNote')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      transactions,
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listHistory,
};
