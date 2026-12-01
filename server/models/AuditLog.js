const mongoose = require('mongoose');

// "Who did what, when". We store ids and action names only, never clinical content or passwords.
const auditLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: String,
    action: { type: String, required: true, index: true },
    entityType: String,
    entityId: String,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
