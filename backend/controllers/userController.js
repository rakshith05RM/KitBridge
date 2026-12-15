const User = require('../models/User');

const ALLOWED_ROLES = ['student', 'sports_manager', 'institution_admin'];

const safeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  institution: user.institution,
  institutionId: user.institutionId || null,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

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
      message: 'An account with this email already exists',
    });
  }

  console.error('User management error:', error.message);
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

const findInstitutionUser = async (req, userId) => {
  if (!userId) return null;
  return User.findOne({ _id: userId, institutionId: req.user.institutionId });
};

// @desc    List users in the caller's institution
// @route   GET /api/users
// @access  Private/InstitutionAdmin
const listUsers = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const filter = { institutionId: req.user.institutionId };
    if (req.query.role && ALLOWED_ROLES.includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.search) {
      const term = String(req.query.search).trim();
      if (term) {
        filter.$or = [
          { name: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 50, 1),
      200
    );

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      users: users.map(safeUser),
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Create a user in the caller's institution
// @route   POST /api/users
// @access  Private/InstitutionAdmin
const createUser = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const { name, email, password } = req.body || {};
    const requestedRole = (req.body || {}).role;

    // The institution is always the admin's own (trusted req.user), never
    // a body-supplied value. Role is whitelisted; anything else -> student.
    const role = ALLOWED_ROLES.includes(requestedRole)
      ? requestedRole
      : 'student';

    const user = await User.createPrivileged({
      name,
      email,
      password,
      institutionId: req.user.institutionId,
      role,
    });

    return res.status(201).json({ success: true, user: safeUser(user) });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Update a user in the caller's institution
// @route   PUT /api/users/:id
// @access  Private/InstitutionAdmin
const updateUser = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const user = await findInstitutionUser(req, req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found in your institution',
      });
    }

    const { name, role } = req.body || {};
    if (name !== undefined) user.name = name;
    if (role !== undefined && ALLOWED_ROLES.includes(role)) {
      user.role = role;
    }

    await user.save();

    return res.status(200).json({ success: true, user: safeUser(user) });
  } catch (error) {
    return handleError(res, error);
  }
};

// @desc    Delete a user from the caller's institution
// @route   DELETE /api/users/:id
// @access  Private/InstitutionAdmin
const deleteUser = async (req, res) => {
  try {
    if (!requireInstitution(req, res)) return undefined;

    const user = await findInstitutionUser(req, req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found in your institution',
      });
    }

    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      });
    }

    if (user.role === 'institution_admin') {
      const adminCount = await User.countDocuments({
        institutionId: req.user.institutionId,
        role: 'institution_admin',
      });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last institution admin',
        });
      }
    }

    await user.deleteOne();

    return res.status(200).json({ success: true, userId: user._id });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
};
