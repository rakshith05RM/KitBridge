const Institution = require('../models/Institution');
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/roleAuth');

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ') || 'Validation failed',
      errors: messages,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'An institution with this name already exists',
    });
  }

  console.error('Institution error:', error.message);
  return res.status(500).json({ success: false, message: 'Server error' });
};

// @desc    List institutions for the registration picker
// @route   GET /api/institutions
// @access  Public (id and name only)
const listInstitutions = async (req, res) => {
  try {
    const institutions = await Institution.find({})
      .select('name')
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({ success: true, institutions });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Get the caller's own institution
// @route   GET /api/institutions/me
// @access  Private
const getMyInstitution = async (req, res) => {
  try {
    if (!req.user.institutionId) {
      return res.status(404).json({
        success: false,
        message: 'No institution is linked to your account',
      });
    }

    const institution = await Institution.findById(req.user.institutionId);
    if (!institution) {
      return res.status(404).json({
        success: false,
        message: 'Institution not found',
      });
    }

    return res.status(200).json({ success: true, institution });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Update the caller's own institution
// @route   PUT /api/institutions/me
// @access  Private/InstitutionAdmin
const updateMyInstitution = async (req, res) => {
  try {
    if (!req.user.institutionId) {
      return res.status(404).json({
        success: false,
        message: 'No institution is linked to your account',
      });
    }

    const institution = await Institution.findById(req.user.institutionId);
    if (!institution) {
      return res.status(404).json({
        success: false,
        message: 'Institution not found',
      });
    }

    // Whitelist editable profile fields. nameKey is recomputed by the
    // model hook; renaming can collide with another institution, which
    // surfaces as a 409 from the unique index.
    const { name, code, location, contactEmail } = req.body || {};
    if (name !== undefined) institution.name = name;
    if (code !== undefined) institution.code = code;
    if (location !== undefined) institution.location = location;
    if (contactEmail !== undefined) institution.contactEmail = contactEmail;

    await institution.save();

    return res.status(200).json({ success: true, institution });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listInstitutions,
  getMyInstitution,
  updateMyInstitution,
  // Exported for route-level composition/tests.
  protect,
  authorizeRoles,
};
