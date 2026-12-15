const BorrowRequest = require('../models/BorrowRequest');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Shared notification helpers. Event notifications for the borrow
// lifecycle are created by the controllers (borrow/issue/return) via the
// best-effort createNotification helper there; this module owns the
// overdue sweep, which must be idempotent: one overdue notification per
// borrow request per due date, enforced by the unique sparse dedupeKey.

const overdueDedupeKey = (borrowRequestId, dueDate) =>
  `overdue:${borrowRequestId}:${new Date(dueDate).toISOString()}`;

const createNotification = async ({
  userId,
  institutionId,
  type,
  title,
  message,
  borrowRequestId = null,
  equipmentId = null,
  dedupeKey = null,
}) => {
  await Notification.create({
    user: userId,
    institution: institutionId,
    type,
    title,
    message,
    borrowRequest: borrowRequestId,
    equipment: equipmentId,
    dedupeKey,
  });
};

// Find overdue issued/partially_returned requests in an institution and
// notify each student (and the institution's staff) once per due date.
// Duplicate-key collisions (11000) mean the notification already exists
// and are silently skipped. Returns how many were newly created.
const sweepOverdueNotifications = async (institutionId) => {
  if (!institutionId) return 0;

  const overdueRequests = await BorrowRequest.find({
    institution: institutionId,
    status: { $in: ['issued', 'partially_returned'] },
    dueDate: { $ne: null, $lt: new Date() },
  })
    .populate('equipment', 'name')
    .populate('student', 'name');

  const outstanding = overdueRequests.filter(
    (request) =>
      (request.issuedQuantity || 0) - (request.returnedQuantity || 0) > 0
  );

  if (outstanding.length === 0) return 0;

  const staff = await User.find({
    institutionId,
    role: { $in: ['sports_manager', 'institution_admin'] },
  }).select('_id');

  let created = 0;

  for (const request of outstanding) {
    const equipmentName =
      (request.equipment && request.equipment.name) || 'equipment';
    const studentName =
      (request.student && request.student.name) || 'A student';
    const dedupeKey = overdueDedupeKey(request._id, request.dueDate);

    const recipients = [
      { userId: request.student && request.student._id, isStudent: true },
      ...staff.map((member) => ({ userId: member._id, isStudent: false })),
    ];

    for (const recipient of recipients) {
      if (!recipient.userId) continue;

      const recipientKey = `${dedupeKey}:${recipient.userId}`;
      try {
        await createNotification({
          userId: recipient.userId,
          institutionId,
          type: 'overdue',
          title: 'Overdue equipment',
          message: recipient.isStudent
            ? `${equipmentName} is overdue — please return it as soon as possible`
            : `${studentName} has overdue ${equipmentName}`,
          borrowRequestId: request._id,
          equipmentId: request.equipment && request.equipment._id,
          dedupeKey: recipientKey,
        });
        created += 1;
      } catch (error) {
        if (error.code !== 11000) throw error;
        // Already notified for this due date — skip quietly.
      }
    }
  }

  return created;
};

module.exports = {
  createNotification,
  sweepOverdueNotifications,
  overdueDedupeKey,
};
