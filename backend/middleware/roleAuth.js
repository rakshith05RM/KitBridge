// Role-based authorization. Use after the protect middleware, which loads
// the trusted user document from the database into req.user.
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no authenticated user',
      });
    }

    // Only the database-loaded role is trusted. Role or institution values
    // supplied by the client in the request body are deliberately ignored.
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: insufficient permissions',
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
module.exports.authorizeRoles = authorizeRoles;
