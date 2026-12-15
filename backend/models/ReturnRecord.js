const mongoose = require('mongoose');

// One document per return event against a borrow request. Multiple
// records can exist per request (partial returns), and their quantities
// always sum to the request's returnedQuantity.
const returnRecordSchema = new mongoose.Schema(
  {
    borrowRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      required: [true, 'Return must belong to a borrow request'],
      index: true,
    },
    equipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Return must reference equipment'],
    },
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: [true, 'Return must belong to an institution'],
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Return must reference the borrowing student'],
    },
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Return receiver is required'],
    },
    goodQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Good quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Good quantity must be a whole number',
      },
    },
    damagedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Damaged quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Damaged quantity must be a whole number',
      },
    },
    lostQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Lost quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Lost quantity must be a whole number',
      },
    },
    conditionNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Condition note must be at most 500 characters'],
      default: '',
    },
    returnedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

returnRecordSchema.virtual('totalQuantity').get(function () {
  return (
    (this.goodQuantity || 0) +
    (this.damagedQuantity || 0) +
    (this.lostQuantity || 0)
  );
});

returnRecordSchema.pre('validate', function () {
  const total =
    (this.goodQuantity || 0) +
    (this.damagedQuantity || 0) +
    (this.lostQuantity || 0);
  if (total < 1) {
    this.invalidate(
      'goodQuantity',
      'A return must include at least 1 unit (good, damaged or lost)'
    );
  }
});

returnRecordSchema.index({ institution: 1, createdAt: -1 });
returnRecordSchema.index({ student: 1, createdAt: -1 });

returnRecordSchema.set('toJSON', { virtuals: true });
returnRecordSchema.set('toObject', { virtuals: true });

const ReturnRecord = mongoose.model('ReturnRecord', returnRecordSchema);

module.exports = ReturnRecord;
