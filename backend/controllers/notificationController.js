const Notification = require('../models/Notification');
const { sweepOverdueNotifications } = require('../utils/notifications');

const handleError = (res, error) => {
  console.error('Notification error:', error.message);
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

// @desc    List my notifications (newest first) with unread count
// @route   GET /api/notifications?unread=true
// @access  Private
const listNotifications = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    // Lazily generate overdue notifications for this institution so the
    // badge/list stay current without a background cron job. Failures
    // here must never break listing existing notifications.
    await sweepOverdueNotifications(req.user.institutionId).catch((error) =>
      console.error('Overdue notification sweep failed:', error.message)
    );

    const filter = { user: req.user._id };
    if (req.query.unread === 'true') filter.isRead = false;

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 50, 1),
      100
    );

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('equipment', 'name category')
        .populate('borrowRequest', 'status dueDate')
        .sort({ createdAt: -1 })
        .limit(limit),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Mark one of my notifications as read
// @route   POST /api/notifications/:id/read
// @access  Private
const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    return res.status(200).json({ success: true, notification });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Mark all my notifications as read
// @route   POST /api/notifications/read-all
// @access  Private
const markAllNotificationsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({
      success: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
