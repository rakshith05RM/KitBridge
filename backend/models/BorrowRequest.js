const mongoose = require('mongoose');

const BORROW_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'issued',
  'partially_returned',
  'returned',
];

const borrowRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Borrow request must belong to a student'],
      index: true,
    },
    equipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Please choose equipment to borrow'],
      index: true,
    },
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: [true, 'Borrow request must belong to an institution'],
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Please provide the requested quantity'],
      min: [1, 'Requested quantity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Requested quantity must be a whole number',
      },
    },
    purpose: {
      type: String,
      trim: true,
      maxlength: [500, 'Purpose must be at most 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: BORROW_STATUSES,
        message: '{VALUE} is not a supported borrow status',
      },
      default: 'pending',
      index: true,
    },
    requestedDueDate: {
      type: Date,
      default: null,
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    decidedAt: {
      type: Date,
      default: null,
    },
    decisionNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Decision note must be at most 500 characters'],
      default: '',
    },
    issuedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Issued quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Issued quantity must be a whole number',
      },
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    issuedAt: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    returnedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Returned quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Returned quantity must be a whole number',
      },
    },
  },
  { timestamps: true }
);

// Quantity still with the borrower. Derived, never stored.
borrowRequestSchema.virtual('outstandingQuantity').get(function () {
  return Math.max((this.issuedQuantity || 0) - (this.returnedQuantity || 0), 0);
});

borrowRequestSchema.virtual('isOverdue').get(function () {
  return (
    ['issued', 'partially_returned'].includes(this.status) &&
    this.outstandingQuantity > 0 &&
    this.dueDate instanceof Date &&
    this.dueDate.getTime() < Date.now()
  );
});

borrowRequestSchema.index({ institution: 1, status: 1, createdAt: -1 });
borrowRequestSchema.index({ student: 1, status: 1, createdAt: -1 });
borrowRequestSchema.index({ equipment: 1, status: 1 });

borrowRequestSchema.set('toJSON', { virtuals: true });
borrowRequestSchema.set('toObject', { virtuals: true });

const BorrowRequest = mongoose.model('BorrowRequest', borrowRequestSchema);

module.exports = BorrowRequest;
module.exports.BORROW_STATUSES = BORROW_STATUSES;
