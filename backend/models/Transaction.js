const mongoose = require('mongoose');

// Append-only ledger of every borrow lifecycle event. Records are only
// ever created (never updated or deleted by application code), which is
// what makes the borrowing/issue/return history trustworthy.
const TRANSACTION_TYPES = [
  'requested',
  'approved',
  'rejected',
  'cancelled',
  'issued',
  'returned',
  'damaged',
  'lost',
];

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: {
        values: TRANSACTION_TYPES,
        message: '{VALUE} is not a supported transaction type',
      },
      required: [true, 'Transaction type is required'],
      index: true,
    },
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: [true, 'Transaction must belong to an institution'],
      index: true,
    },
    // Who performed the action (student, manager or admin).
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Transaction actor is required'],
    },
    // The borrowing student the event concerns (usually actor for
    // student-initiated events, the requester for staff actions).
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    equipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      default: null,
    },
    borrowRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      default: null,
      index: true,
    },
    returnRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReturnRecord',
      default: null,
    },
    quantity: {
      type: Number,
      default: 0,
      min: [0, 'Transaction quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Transaction quantity must be a whole number',
      },
    },
    goodQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Quantity cannot be negative'],
    },
    damagedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Quantity cannot be negative'],
    },
    lostQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Quantity cannot be negative'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Note must be at most 500 characters'],
      default: '',
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ institution: 1, createdAt: -1 });
transactionSchema.index({ student: 1, createdAt: -1 });
transactionSchema.index({ institution: 1, type: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
module.exports.TRANSACTION_TYPES = TRANSACTION_TYPES;
