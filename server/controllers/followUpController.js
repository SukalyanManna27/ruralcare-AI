const Consultation = require('../models/Consultation');
const FollowUp = require('../models/FollowUp');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { todayString } = require('../utils/helpers');
const { assertCanAccessPatient } = require('../services/patientService');
const { bucketFilter, withEffectiveStatus } = require('../services/followUpService');
const { notifyPatient } = require('../services/notificationService');
const { audit } = require('../services/auditService');

const POPULATE = [
  { path: 'patient', select: 'name patientCode' },
  { path: 'assignedHealthWorker', select: 'name' },
  { path: 'createdBy', select: 'name' },
];

// POST /api/followups  (doctor)
async function createFollowUp(req, res) {
  const { patientId, consultationId, assignedHealthWorkerId, dueDate, reason, instructions } = req.body;

  await assertCanAccessPatient(req.user, patientId);
  if (dueDate < todayString()) throw new ApiError(400, 'The follow-up date cannot be in the past');

  const worker = await User.findOne({ _id: assignedHealthWorkerId, role: 'HEALTH_WORKER', isActive: true });
  if (!worker) throw new ApiError(404, 'Health worker not found');
  if (consultationId && !(await Consultation.exists({ _id: consultationId, patient: patientId }))) {
    throw new ApiError(404, 'Consultation not found for this patient');
  }

  const followUp = await FollowUp.create({
    patient: patientId,
    consultation: consultationId,
    createdBy: req.user._id,
    assignedHealthWorker: worker._id,
    dueDate,
    reason,
    instructions,
  });

  await notifyPatient(patientId, 'Follow-up planned', `A follow-up visit is planned for ${dueDate}.`);
  await audit(req, 'CREATE_FOLLOWUP', 'FollowUp', followUp._id);
  res.status(201).json({ followUp });
}

// GET /api/followups?bucket=today|overdue|upcoming|completed|missed
async function listFollowUps(req, res) {
  const { role, _id, patientProfile } = req.user;
  const scope = {};
  if (role === 'PATIENT') scope.patient = patientProfile;
  else if (role === 'HEALTH_WORKER') scope.assignedHealthWorker = _id;
  else if (role === 'DOCTOR') scope.createdBy = _id;

  const today = todayString();
  const filter = { ...scope, ...bucketFilter(req.query.bucket, today) };
  const sortOrder = req.query.bucket === 'completed' || req.query.bucket === 'missed' ? -1 : 1;
  const followUps = await FollowUp.find(filter).sort({ dueDate: sortOrder }).limit(100).populate(POPULATE);
  res.json({ followUps: followUps.map((followUp) => withEffectiveStatus(followUp, today)) });
}

// PATCH /api/followups/:id
async function updateFollowUp(req, res) {
  const followUp = await FollowUp.findById(req.params.id);
  if (!followUp) throw new ApiError(404, 'Follow-up not found');
  if (followUp.status !== 'PENDING') throw new ApiError(400, 'This follow-up is already closed');

  const { role, _id } = req.user;
  const allowed =
    role === 'ADMIN' ||
    (role === 'HEALTH_WORKER' && String(followUp.assignedHealthWorker) === String(_id)) ||
    (role === 'DOCTOR' && String(followUp.createdBy) === String(_id));
  if (!allowed) throw new ApiError(403, 'You cannot change this follow-up');

  followUp.status = req.body.status;
  followUp.outcomeNote = req.body.outcomeNote;
  if (req.body.status === 'COMPLETED') followUp.completedAt = new Date();
  await followUp.save();

  await audit(req, `FOLLOWUP_${req.body.status}`, 'FollowUp', followUp._id);
  res.json({ followUp: withEffectiveStatus(followUp) });
}

module.exports = { createFollowUp, listFollowUps, updateFollowUp };
