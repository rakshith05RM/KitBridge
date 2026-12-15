const BorrowRequest = require('../models/BorrowRequest');
const Equipment = require('../models/Equipment');
const Notification = require('../models/Notification');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { sweepOverdueNotifications } = require('../utils/notifications');

const handleError = (res, error) => {
  console.error('Dashboard error:', error.message);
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

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const recentNotifications = (userId, limit = 5) =>
  Notification.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('type title message isRead createdAt');

const populateRequest = (query) =>
  query
    .populate('equipment', 'name category availableQuantity totalQuantity')
    .populate('student', 'name email');

// @desc    Student dashboard aggregates
// @route   GET /api/dashboard/student
// @access  Private/Student
const studentDashboard = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    await sweepOverdueNotifications(req.user.institutionId).catch(() => {});

    const now = new Date();
    const filter = { student: req.user._id };

    const [activeBorrows, pendingRequests, overdueRequests, unreadCount, recent] =
      await Promise.all([
        populateRequest(
          BorrowRequest.find({
            ...filter,
            status: { $in: ['issued', 'partially_returned'] },
          })
            .sort({ dueDate: 1 })
            .limit(10)
        ),
        BorrowRequest.countDocuments({ ...filter, status: 'pending' }),
        BorrowRequest.countDocuments({
          ...filter,
          status: { $in: ['issued', 'partially_returned'] },
          dueDate: { $ne: null, $lt: now },
        }),
        Notification.countDocuments({ user: req.user._id, isRead: false }),
        recentNotifications(req.user._id),
      ]);

    const activeWithOutstanding = activeBorrows
      .map((request) => request.toJSON())
      .filter((request) => (request.outstandingQuantity || 0) > 0);

    return res.status(200).json({
      success: true,
      dashboard: {
        role: 'student',
        activeBorrows: activeWithOutstanding,
        activeBorrowCount: activeWithOutstanding.length,
        pendingRequestCount: pendingRequests,
        overdueCount: overdueRequests,
        unreadNotificationCount: unreadCount,
        recentNotifications: recent,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Sports manager dashboard aggregates
// @route   GET /api/dashboard/sports-manager
// @access  Private/SportsManager|InstitutionAdmin
const sportsManagerDashboard = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    await sweepOverdueNotifications(req.user.institutionId).catch(() => {});

    const institutionId = req.user.institutionId;
    const now = new Date();

    const [
      pendingCount,
      issuedTodayCount,
      overdueCount,
      lowStockEquipment,
      recentActivity,
      recent,
    ] = await Promise.all([
      BorrowRequest.countDocuments({
        institution: institutionId,
        status: 'pending',
      }),
      BorrowRequest.countDocuments({
        institution: institutionId,
        issuedAt: { $gte: startOfToday() },
      }),
      BorrowRequest.countDocuments({
        institution: institutionId,
        status: { $in: ['issued', 'partially_returned'] },
        dueDate: { $ne: null, $lt: now },
      }),
      Equipment.find({
        institution: institutionId,
        availableQuantity: { $lte: 2 },
        totalQuantity: { $gt: 0 },
      })
        .select('name category availableQuantity totalQuantity damagedQuantity lostQuantity')
        .sort({ availableQuantity: 1 })
        .limit(10),
      Transaction.find({ institution: institutionId })
        .populate('actor', 'name role')
        .populate('student', 'name')
        .populate('equipment', 'name')
        .sort({ createdAt: -1 })
        .limit(10),
      recentNotifications(req.user._id),
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        role: 'sports_manager',
        pendingApprovalCount: pendingCount,
        issuedTodayCount,
        overdueCount,
        lowStockEquipment,
        recentActivity,
        recentNotifications: recent,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Institution admin dashboard aggregates
// @route   GET /api/dashboard/institution-admin
// @access  Private/InstitutionAdmin
const institutionAdminDashboard = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    await sweepOverdueNotifications(req.user.institutionId).catch(() => {});

    const institutionId = req.user.institutionId;
    const now = new Date();

    const [
      usersByRole,
      equipmentTotals,
      pendingCount,
      overdueCount,
      outstandingRequests,
      recent,
    ] = await Promise.all([
      User.aggregate([
        { $match: { institutionId } },
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      Equipment.aggregate([
        { $match: { institution: institutionId } },
        {
          $group: {
            _id: null,
            equipmentCount: { $sum: 1 },
            totalQuantity: { $sum: '$totalQuantity' },
            availableQuantity: { $sum: '$availableQuantity' },
            damagedQuantity: { $sum: '$damagedQuantity' },
            lostQuantity: { $sum: '$lostQuantity' },
          },
        },
      ]),
      BorrowRequest.countDocuments({
        institution: institutionId,
        status: 'pending',
      }),
      BorrowRequest.countDocuments({
        institution: institutionId,
        status: { $in: ['issued', 'partially_returned'] },
        dueDate: { $ne: null, $lt: now },
      }),
      populateRequest(
        BorrowRequest.find({
          institution: institutionId,
          status: { $in: ['issued', 'partially_returned'] },
        })
          .sort({ dueDate: 1 })
          .limit(10)
      ),
      recentNotifications(req.user._id),
    ]);

    const roleCounts = { student: 0, sports_manager: 0, institution_admin: 0 };
    usersByRole.forEach(({ _id, count }) => {
      if (Object.prototype.hasOwnProperty.call(roleCounts, _id)) {
        roleCounts[_id] = count;
      }
    });

    const totals = equipmentTotals[0] || {
      equipmentCount: 0,
      totalQuantity: 0,
      availableQuantity: 0,
      damagedQuantity: 0,
      lostQuantity: 0,
    };

    return res.status(200).json({
      success: true,
      dashboard: {
        role: 'institution_admin',
        usersByRole: roleCounts,
        equipmentCount: totals.equipmentCount,
        totalQuantity: totals.totalQuantity,
        availableQuantity: totals.availableQuantity,
        damagedQuantity: totals.damagedQuantity,
        lostQuantity: totals.lostQuantity,
        outstandingQuantity:
          totals.totalQuantity -
          totals.availableQuantity -
          totals.damagedQuantity -
          totals.lostQuantity,
        pendingApprovalCount: pendingCount,
        overdueCount,
        outstandingRequests: outstandingRequests
          .map((request) => request.toJSON())
          .filter((request) => (request.outstandingQuantity || 0) > 0),
        recentNotifications: recent,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  studentDashboard,
  sportsManagerDashboard,
  institutionAdminDashboard,
};
