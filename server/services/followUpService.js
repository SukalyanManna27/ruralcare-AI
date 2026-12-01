const { todayString } = require('../utils/helpers');

// The status shown to users. OVERDUE is calculated, never stored.
function effectiveStatus(followUp, today = todayString()) {
  if (followUp.status === 'PENDING' && followUp.dueDate < today) return 'OVERDUE';
  return followUp.status;
}

function withEffectiveStatus(followUp, today = todayString()) {
  const plain = followUp.toObject ? followUp.toObject() : followUp;
  return { ...plain, displayStatus: effectiveStatus(plain, today) };
}

// MongoDB filter for each group on the health worker dashboard.
// Date strings in YYYY-MM-DD form compare correctly as plain text.
function bucketFilter(bucket, today = todayString()) {
  switch (bucket) {
    case 'today':
      return { status: 'PENDING', dueDate: today };
    case 'overdue':
      return { status: 'PENDING', dueDate: { $lt: today } };
    case 'upcoming':
      return { status: 'PENDING', dueDate: { $gt: today } };
    case 'completed':
      return { status: 'COMPLETED' };
    case 'missed':
      return { status: 'MISSED' };
    default:
      return {};
  }
}

module.exports = { effectiveStatus, withEffectiveStatus, bucketFilter };
