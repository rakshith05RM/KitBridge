const Equipment = require('../models/Equipment');

// Single choke point for stock movements. Every helper runs inside a
// caller-supplied Mongoose session/transaction and uses conditional
// atomic updates, so concurrent issues cannot overbook equipment or
// drive any quantity negative.
//
// Invariant maintained across issue/return:
//   available + outstanding + damaged + lost = total
// ("outstanding" is tracked on BorrowRequest records.)

const assertPositiveInteger = (value, label) => {
  if (!Number.isInteger(value) || value < 1) {
    const error = new Error(`${label} must be a positive whole number`);
    error.statusCode = 400;
    throw error;
  }
};

const assertNonNegativeInteger = (value, label) => {
  if (!Number.isInteger(value) || value < 0) {
    const error = new Error(`${label} must be a non-negative whole number`);
    error.statusCode = 400;
    throw error;
  }
};

// Issue `quantity` units: decrement available only when enough stock
// remains. Throws a 400 error when the equipment is missing or stock is
// insufficient, so the surrounding transaction aborts without changes.
const issueStock = async (session, equipmentId, quantity) => {
  assertPositiveInteger(quantity, 'Issued quantity');

  const updated = await Equipment.findOneAndUpdate(
    {
      _id: equipmentId,
      availableQuantity: { $gte: quantity },
    },
    { $inc: { availableQuantity: -quantity } },
    { new: true, session }
  );

  if (!updated) {
    const error = new Error(
      'Insufficient available stock for this equipment'
    );
    error.statusCode = 400;
    throw error;
  }

  return updated;
};

// Return units in three condition buckets:
//   good    -> back to availableQuantity
//   damaged -> written off to damagedQuantity (total unchanged)
//   lost    -> written off to lostQuantity (total unchanged)
// All buckets must be non-negative integers and at least one must be > 0.
const returnStock = async (
  session,
  equipmentId,
  { good = 0, damaged = 0, lost = 0 }
) => {
  assertNonNegativeInteger(good, 'Good quantity');
  assertNonNegativeInteger(damaged, 'Damaged quantity');
  assertNonNegativeInteger(lost, 'Lost quantity');

  if (good + damaged + lost < 1) {
    const error = new Error('Return quantities must total at least 1');
    error.statusCode = 400;
    throw error;
  }

  const updated = await Equipment.findOneAndUpdate(
    { _id: equipmentId },
    {
      $inc: {
        availableQuantity: good,
        damagedQuantity: damaged,
        lostQuantity: lost,
      },
    },
    { new: true, session }
  );

  if (!updated) {
    const error = new Error('Equipment not found');
    error.statusCode = 404;
    throw error;
  }

  return updated;
};

module.exports = {
  issueStock,
  returnStock,
};
