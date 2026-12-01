const Consultation = require('../models/Consultation');
const ApiError = require('../utils/ApiError');

// Who may open a patient's record?
//   Health worker -> any patient (they register and look after patients)
//   Doctor        -> only patients who have a consultation assigned to that doctor
//   Patient       -> only their own record
//   Admin         -> nobody (admins see statistics, not patient records)
async function canAccessPatient(user, patientId) {
  if (user.role === 'HEALTH_WORKER') return true;
  if (user.role === 'PATIENT') return String(user.patientProfile) === String(patientId);
  if (user.role === 'DOCTOR') {
    return Boolean(await Consultation.exists({ patient: patientId, doctor: user._id }));
  }
  return false;
}

async function assertCanAccessPatient(user, patientId) {
  if (!(await canAccessPatient(user, patientId))) {
    throw new ApiError(403, 'You do not have access to this patient');
  }
}

module.exports = { canAccessPatient, assertCanAccessPatient };
