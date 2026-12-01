import FollowUp from '../models/FollowUp.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { asyncHandler, parseDateOnly, startOfToday } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';
import { bucketFor, refreshOverdue } from '../services/followUpService.js';
import { notifyPatient, notifyUser } from '../services/notificationService.js';

const populateFollowUp = (query) =>
  query
    .populate('patient', 'name phone')
    .populate('doctor assignedHealthWorker', 'name');

// POST /api/followups   (doctor)
export const createFollowUp = asyncHandler(async (req, res) => {
  const { patientId, consultationId, followUpDate, reason, instructions, assignedHealthWorker } = req.body;

  const patient = await Patient.findById(patientId);
  if (!patient) throw new AppError('Patient not found.', 404);
  const healthWorker = await User.findOne({ _id: assignedHealthWorker, role: ROLES.HEALTH_WORKER, isActive: true });
  if (!healthWorker) throw new AppError('Assigned health worker not found.', 404);

  const date = parseDateOnly(followUpDate);
  if (date < startOfToday()) throw new AppError('The follow-up date cannot be in the past.', 400);

  const followUp = await FollowUp.create({
    patient: patient._id,
    consultation: consultationId,
    doctor: req.user._id,
    assignedHealthWorker: healthWorker._id,
    followUpDate: date,
    reason,
    instructions,
  });

  await notifyUser(healthWorker._id, `New follow-up assigned for ${followUpDate}.`, 'FOLLOW_UP');
  await notifyPatient(patient._id, `A follow-up has been scheduled for ${followUpDate}.`, 'FOLLOW_UP');
  await logAudit(req, 'CREATE_FOLLOWUP', 'FollowUp', followUp._id);
  res.status(201).json({ success: true, followUp });
});

// GET /api/followups  ?status=&patient=
// Each item gets a `bucket` (today / overdue / upcoming / completed / missed)
// so the dashboards can group them without doing date maths in the browser.
export const listFollowUps = asyncHandler(async (req, res) => {
  await refreshOverdue();

  const filter = {};
  if (req.user.role === ROLES.PATIENT) {
    const own = await Patient.findOne({ user: req.user._id }).select('_id');
    filter.patient = own?._id;
  } else {
    if (req.user.role === ROLES.HEALTH_WORKER) filter.assignedHealthWorker = req.user._id;
    if (req.user.role === ROLES.DOCTOR) filter.doctor = req.user._id;
    if (req.query.patient) filter.patient = req.query.patient;
  }
  if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };

  const followUps = await populateFollowUp(FollowUp.find(filter).sort({ followUpDate: 1 }).limit(200));
  const withBucket = followUps.map((item) => ({ ...item.toObject(), bucket: bucketFor(item) }));
  res.json({ success: true, followUps: withBucket });
});

// PATCH /api/followups/:id   body: { status?, outcomeNotes?, followUpDate? }
// Health worker / doctor: mark COMPLETED or MISSED. Doctor: reschedule with a new date.
export const updateFollowUp = asyncHandler(async (req, res) => {
  const followUp = await FollowUp.findById(req.params.id);
  if (!followUp) throw new AppError('Follow-up not found.', 404);

  const { status, outcomeNotes, followUpDate } = req.body;
  const isOwner =
    String(followUp.assignedHealthWorker) === String(req.user._id) ||
    String(followUp.doctor) === String(req.user._id);
  if (req.user.role !== ROLES.ADMIN && !isOwner) throw new AppError('Not allowed.', 403);

  if (followUpDate) {
    if (req.user.role === ROLES.HEALTH_WORKER) throw new AppError('Only the doctor can reschedule.', 403);
    const date = parseDateOnly(followUpDate);
    if (date < startOfToday()) throw new AppError('The follow-up date cannot be in the past.', 400);
    followUp.followUpDate = date;
    followUp.status = 'PENDING';
  }
  if (status) {
    if (followUp.status === 'COMPLETED') throw new AppError('This follow-up is already completed.', 409);
    followUp.status = status;
  }
  if (outcomeNotes !== undefined) followUp.outcomeNotes = outcomeNotes;
  await followUp.save();

  await logAudit(req, 'UPDATE_FOLLOWUP', 'FollowUp', followUp._id, `status=${followUp.status}`);
  res.json({ success: true, followUp });
});
