const Consultation = require('../models/Consultation');
const ApiError = require('../utils/ApiError');

const PRIORITY_ORDER = { URGENT: 0, HIGH: 1, MODERATE: 2, NORMAL: 3 };

// The doctor's waiting queue. Plain sorting rules, no AI:
// 1. higher queue priority first, 2. then whoever was sent to the doctor first.
function sortQueue(consultations) {
  return [...consultations].sort((a, b) => {
    const byPriority = PRIORITY_ORDER[a.queuePriority] - PRIORITY_ORDER[b.queuePriority];
    if (byPriority !== 0) return byPriority;
    return new Date(a.sentToDoctorAt || a.createdAt) - new Date(b.sentToDoctorAt || b.createdAt);
  });
}

// Loads a consultation and checks the caller is allowed to see it.
async function loadConsultationForUser(consultationId, user) {
  const consultation = await Consultation.findById(consultationId);
  if (!consultation) throw new ApiError(404, 'Consultation not found');

  const { role, _id, patientProfile } = user;
  const isHealthWorker = role === 'HEALTH_WORKER';
  const isAssignedDoctor = role === 'DOCTOR' && String(consultation.doctor) === String(_id);
  const isOwnPatient = role === 'PATIENT' && String(consultation.patient) === String(patientProfile);

  if (!isHealthWorker && !isAssignedDoctor && !isOwnPatient) {
    throw new ApiError(403, 'You do not have access to this consultation');
  }
  return consultation;
}

module.exports = { sortQueue, loadConsultationForUser };
