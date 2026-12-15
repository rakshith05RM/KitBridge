const BorrowRequest = require('../models/BorrowRequest');
const Equipment = require('../models/Equipment');

const handleError = (res, error) => {
  console.error('Report error:', error.message);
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

const dateRangeFilter = (field, req) => {
  const from = parseDate(req.query.from);
  const to = parseDate(req.query.to);
  if (!from && !to) return {};
  const range = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return { [field]: range };
};

// @desc    Equipment usage report (borrows + issued qty per equipment)
// @route   GET /api/reports/usage?from=&to=
// @access  Private/SportsManager|InstitutionAdmin
const usageReport = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const institutionId = req.user.institutionId;
    const range = dateRangeFilter('createdAt', req);

    const [equipment, usage] = await Promise.all([
      Equipment.find({ institution: institutionId }).select(
        'name category totalQuantity availableQuantity damagedQuantity lostQuantity'
      ),
      BorrowRequest.aggregate([
        { $match: { institution: institutionId, ...range } },
        {
          $group: {
            _id: '$equipment',
            borrowCount: { $sum: 1 },
            issuedQuantity: { $sum: '$issuedQuantity' },
            returnedQuantity: { $sum: '$returnedQuantity' },
          },
        },
      ]),
    ]);

    const usageByEquipment = new Map(
      usage.map((row) => [String(row._id), row])
    );

    const report = equipment.map((item) => {
      const entry = usageByEquipment.get(String(item._id)) || {};
      return {
        equipmentId: item._id,
        name: item.name,
        category: item.category,
        totalQuantity: item.totalQuantity,
        availableQuantity: item.availableQuantity,
        damagedQuantity: item.damagedQuantity,
        lostQuantity: item.lostQuantity,
        borrowCount: entry.borrowCount || 0,
        issuedQuantity: entry.issuedQuantity || 0,
        returnedQuantity: entry.returnedQuantity || 0,
        outstandingQuantity:
          (entry.issuedQuantity || 0) - (entry.returnedQuantity || 0),
      };
    });

    return res.status(200).json({ success: true, report });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Equipment availability report
// @route   GET /api/reports/availability
// @access  Private/SportsManager|InstitutionAdmin
const availabilityReport = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const equipment = await Equipment.find({
      institution: req.user.institutionId,
    })
      .select('name category totalQuantity availableQuantity damagedQuantity lostQuantity')
      .sort({ name: 1 });

    const report = equipment.map((item) => ({
      equipmentId: item._id,
      name: item.name,
      category: item.category,
      totalQuantity: item.totalQuantity,
      availableQuantity: item.availableQuantity,
      damagedQuantity: item.damagedQuantity,
      lostQuantity: item.lostQuantity,
      outstandingQuantity:
        item.totalQuantity -
        item.availableQuantity -
        item.damagedQuantity -
        item.lostQuantity,
      availabilityPercent: item.totalQuantity
        ? Math.round((item.availableQuantity / item.totalQuantity) * 10000) / 100
        : 0,
    }));

    return res.status(200).json({ success: true, report });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Borrowing report (requests by status/user, date-ranged)
// @route   GET /api/reports/borrowing?from=&to=
// @access  Private/SportsManager|InstitutionAdmin
const borrowingReport = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const institutionId = req.user.institutionId;
    const range = dateRangeFilter('createdAt', req);

    const [byStatus, requests] = await Promise.all([
      BorrowRequest.aggregate([
        { $match: { institution: institutionId, ...range } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      BorrowRequest.find({ institution: institutionId, ...range })
        .populate('student', 'name email')
        .populate('equipment', 'name category')
        .sort({ createdAt: -1 })
        .limit(500),
    ]);

    const statusCounts = {};
    byStatus.forEach(({ _id, count }) => {
      statusCounts[_id] = count;
    });

    const report = requests.map((request) => {
      const json = request.toJSON();
      return {
        borrowRequestId: json._id,
        student: json.student,
        equipment: json.equipment,
        quantity: json.quantity,
        issuedQuantity: json.issuedQuantity,
        returnedQuantity: json.returnedQuantity,
        outstandingQuantity: json.outstandingQuantity,
        status: json.status,
        dueDate: json.dueDate,
        createdAt: json.createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      report,
      summary: { byStatus: statusCounts, total: report.length },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Overdue report
// @route   GET /api/reports/overdue
// @access  Private/SportsManager|InstitutionAdmin
const overdueReport = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const requests = await BorrowRequest.find({
      institution: req.user.institutionId,
      status: { $in: ['issued', 'partially_returned'] },
      dueDate: { $ne: null, $lt: new Date() },
    })
      .populate('student', 'name email')
      .populate('equipment', 'name category')
      .sort({ dueDate: 1 });

    const report = requests
      .map((request) => {
        const json = request.toJSON();
        return {
          borrowRequestId: json._id,
          student: json.student,
          equipment: json.equipment,
          issuedQuantity: json.issuedQuantity,
          returnedQuantity: json.returnedQuantity,
          outstandingQuantity: json.outstandingQuantity,
          dueDate: json.dueDate,
          daysOverdue: Math.max(
            Math.floor((Date.now() - new Date(json.dueDate).getTime()) / 86400000),
            0
          ),
        };
      })
      .filter((row) => row.outstandingQuantity > 0);

    return res.status(200).json({ success: true, report, count: report.length });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  usageReport,
  availabilityReport,
  borrowingReport,
  overdueReport,
};
