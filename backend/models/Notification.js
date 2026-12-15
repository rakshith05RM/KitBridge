const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'request_submitted',
  'request_approved',
  'request_rejected',
  'request_cancelled',
  'issued',
  'returned',
  'overdue',
  'general',
];

const notificationSchema = new mongoose.Schema(
  {
    // Recipient. Notifications are strictly per-user.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Notification recipient is required'],
      index: true,
    },
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: [true, 'Notification must belong to an institution'],
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: NOTIFICATION_TYPES,
        message: '{VALUE} is not a supported notification type',
      },
      default: 'general',
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [160, 'Notification title must be at most 160 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [600, 'Notification message must be at most 600 characters'],
    },
    borrowRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      default: null,
    },
    equipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Used by the overdue sweep to guarantee one overdue notification
    // per borrow request per due date instead of spamming on every load.
    dedupeKey: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
      trim: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
