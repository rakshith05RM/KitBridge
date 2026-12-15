const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes by verifying the JWT and loading the authenticated user
// from the database. Role and institution are always taken from the
// trusted database document, never from the token payload or request body.
const protect = async (req, res, next) => {
  let token;

  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token',
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not configured');
    return res.status(500).json({
      success: false,
      message: 'Authentication is not configured',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token invalid',
      });
    }

    // Always load the user from MongoDB so deleted users lose access
    // immediately and role/institution reflect the current trusted data.
    req.user = await User.findById(userId);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user no longer exists',
      });
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token expired',
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token invalid',
      });
    }

    console.error('Authentication error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token invalid',
    });
  }
};

module.exports = protect;
module.exports.protect = protect;
