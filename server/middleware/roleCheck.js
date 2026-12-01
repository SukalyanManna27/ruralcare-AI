const ApiError = require('../utils/ApiError');

// Usage: router.get('/', protect, authorize('DOCTOR', 'ADMIN'), handler)
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to do this');
    }
    next();
  };
}

module.exports = { authorize };
