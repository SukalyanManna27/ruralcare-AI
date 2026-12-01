const Referral = require('../models/Referral');
const Appointment = require('../models/Appointment');

// The only allowed order of statuses. Plain rules, no AI.
const TRANSITIONS = {
  CREATED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['SCHEDULED', 'CANCELLED'],
  SCHEDULED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

// Who may change a referral?
//   Admin                      -> anything
//   Staff of RECEIVING facility -> accept, complete, cancel
//   Staff of REFERRING facility, or its creator -> cancel only
function canManageReferral(user, referral, targetStatus) {
  if (user.role === 'ADMIN') return true;
  const myFacility = user.facility && String(user.facility);
  if (myFacility && myFacility === String(referral.receivingFacility)) return true;
  const isReferringSide = (myFacility && myFacility === String(referral.referringFacility)) || String(referral.createdBy) === String(user._id);
  return isReferringSide && targetStatus === 'CANCELLED';
}

// MongoDB filter for "referrals this user may see".
function referralScope(user) {
  if (user.role === 'PATIENT') return { patient: user.patientProfile };
  if (user.role === 'ADMIN') return {};
  const conditions = [{ createdBy: user._id }];
  if (user.facility) conditions.push({ referringFacility: user.facility }, { receivingFacility: user.facility });
  return { $or: conditions };
}

// When a referral is cancelled or completed, keep its appointment in step.
async function syncAppointment(referral, newStatus) {
  if (!referral.appointment) return;
  if (newStatus === 'CANCELLED') {
    await Appointment.updateOne({ _id: referral.appointment, status: 'BOOKED' }, { status: 'CANCELLED' });
  } else if (newStatus === 'COMPLETED') {
    await Appointment.updateOne({ _id: referral.appointment, status: 'BOOKED' }, { status: 'COMPLETED' });
  }
}

const POPULATE = [
  { path: 'patient', select: 'name patientCode' },
  { path: 'referringFacility', select: 'name type' },
  { path: 'receivingFacility', select: 'name type' },
  { path: 'appointment', select: 'date time status' },
];

module.exports = { TRANSITIONS, canTransition, canManageReferral, referralScope, syncAppointment, POPULATE, Referral };
