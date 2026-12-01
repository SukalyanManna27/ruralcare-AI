const AuditLog = require('../models/AuditLog');

// Records an important action. A failure to write the log must never break the user's request.
async function audit(req, action, entityType, entityId) {
  try {
    await AuditLog.create({
      user: req.user?._id,
      role: req.user?.role,
      action,
      entityType,
      entityId: entityId ? String(entityId) : undefined,
      ip: req.ip,
    });
  } catch (error) {
    console.error('Audit log failed:', error.message);
  }
}

module.exports = { audit };
