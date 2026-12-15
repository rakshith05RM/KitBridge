const mongoose = require('mongoose');

// Stock invariant (enforced by validators here and by the transactional
// helpers in utils/inventory.js):
//   availableQuantity + outstanding + damagedQuantity + lostQuantity
//     = totalQuantity
// where "outstanding" is the quantity currently issued to borrowers and
// lives on BorrowRequest records, not on this document.
const equipmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide the equipment name'],
      trim: true,
      maxlength: [120, 'Equipment name must be at most 120 characters'],
    },
    category: {
      type: String,
      trim: true,
      maxlength: [60, 'Category must be at most 60 characters'],
      default: 'General',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters'],
      default: '',
    },
    condition: {
      type: String,
      trim: true,
      maxlength: [120, 'Condition note must be at most 120 characters'],
      default: '',
    },
    institution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: [true, 'Equipment must belong to an institution'],
      index: true,
    },
    totalQuantity: {
      type: Number,
      required: [true, 'Please provide the total quantity'],
      min: [0, 'Total quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Total quantity must be a whole number',
      },
    },
    availableQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Available quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Available quantity must be a whole number',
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
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

equipmentSchema.pre('validate', function () {
  if (this.$isNew && this.availableQuantity === undefined) {
    this.availableQuantity = this.totalQuantity;
  }

  if (
    Number.isInteger(this.totalQuantity) &&
    Number.isInteger(this.availableQuantity) &&
    this.availableQuantity > this.totalQuantity
  ) {
    this.invalidate(
      'availableQuantity',
      'Available quantity cannot exceed total quantity'
    );
  }

  const accounted =
    (this.availableQuantity || 0) +
    (this.damagedQuantity || 0) +
    (this.lostQuantity || 0);
  if (Number.isInteger(this.totalQuantity) && accounted > this.totalQuantity) {
    this.invalidate(
      'totalQuantity',
      'Total quantity is less than available + damaged + lost quantities'
    );
  }
});

equipmentSchema.index({ institution: 1, name: 1 });
equipmentSchema.index({ institution: 1, category: 1 });

const Equipment = mongoose.model('Equipment', equipmentSchema);

module.exports = Equipment;
