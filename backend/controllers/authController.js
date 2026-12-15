const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Only these user fields may leave the server. The password hash is never
// included, even when a document was deliberately loaded with it for login.
const safeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  institution: user.institution,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

const sendAuthResponse = (res, user, statusCode) => {
  const token = generateToken(user._id);

  return res.status(statusCode).json({
    success: true,
    token,
    user: safeUser(user),
  });
};

const normalizeEmail = (email) => {
  if (typeof email !== 'string') {
    return '';
  }

  return email.trim().toLowerCase();
};

const handleAuthError = (res, error) => {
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

  console.error('Authentication error:', error.message);
  return res.status(500).json({
    success: false,
    message: 'Server error',
  });
};

// @desc    Register a student account
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, institution } = req.body || {};

    // Whitelist accepted registration fields and explicitly force the
    // student role. Any client-supplied role is ignored here; the User
    // model provides a second safeguard against privileged self-assignment.
    const user = await User.create({
      name,
      email,
      password,
      institution,
      role: 'student',
    });

    return sendAuthResponse(res, user, 201);
  } catch (error) {
    return handleAuthError(res, error);
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password'
    );

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    return sendAuthResponse(res, user, 200);
  } catch (error) {
    return handleAuthError(res, error);
  }
};

// @desc    Get the authenticated user's profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: safeUser(req.user),
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
};

module.exports = {
  register,
  login,
  getMe,
};
