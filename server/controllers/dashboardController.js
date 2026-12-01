const Appointment = require('../models/Appointment');
const AuditLog = require('../models/AuditLog');
const Consultation = require('../models/Consultation');
const Facility = require('../models/Facility');
const FollowUp = require('../models/FollowUp');
const Notification = require('../models/Notification');
const Patient = require('../models/Patient');
const Referral = require('../models/Referral');
const User = require('../models/User');
const { todayString, addDays } = require('../utils/helpers');
const { sortQueue } = require('../services/consultationService');
const { bucketFilter, withEffectiveStatus } = require('../services/followUpService');
const { referralScope, POPULATE: REFERRAL_POPULATE } = require('../services/referralService');

const OPEN_REFERRAL = { $in: ['CREATED', 'ACCEPTED', 'SCHEDULED'] };
const PATIENT_BRIEF = 'name dateOfBirth gender patientCode';
const FOLLOWUP_POPULATE = [
  { path: 'patient', select: 'name patientCode' },
  { path: 'assignedHealthWorker', select: 'name' },
];

// Turns [{ _id: 'CREATED', count: 3 }] into { CREATED: 3 }
const toCounts = (rows) => Object.fromEntries(rows.map((row) => [row._id, row.count]));
const countBy = (Model, field) => Model.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]).then(toCounts);

// GET /api/dashboard/doctor
async function doctorDashboard(req, res) {
  const today = todayString();
  const [todaysConsultations, waiting, pendingReferrals, upcoming] = await Promise.all([
    Consultation.countDocuments({ doctor: req.user._id, visitDate: today, status: { $in: ['WAITING', 'COMPLETED'] } }),
    Consultation.find({ doctor: req.user._id, status: 'WAITING' }).populate('patient', PATIENT_BRIEF),
    Referral.find({ ...referralScope(req.user), status: OPEN_REFERRAL }).sort({ createdAt: -1 }).limit(10).populate(REFERRAL_POPULATE),
    FollowUp.find({ createdBy: req.user._id, status: 'PENDING', dueDate: { $gte: today } }).sort({ dueDate: 1 }).limit(5).populate(FOLLOWUP_POPULATE),
  ]);

  const queue = sortQueue(waiting);
  res.json({
    todaysConsultations,
    queue,
    highPriority: queue.filter((c) => ['HIGH', 'URGENT'].includes(c.queuePriority)),
    pendingReferrals,
    upcomingFollowUps: upcoming.map((f) => withEffectiveStatus(f, today)),
  });
}

// GET /api/dashboard/healthworker
async function healthWorkerDashboard(req, res) {
  const today = todayString();
  const mine = { assignedHealthWorker: req.user._id };
  const buckets = ['today', 'overdue', 'upcoming', 'completed'];

  const lists = await Promise.all(
    buckets.map((bucket) =>
      FollowUp.find({ ...mine, ...bucketFilter(bucket, today) })
        .sort({ dueDate: bucket === 'completed' ? -1 : 1 })
        .limit(20)
        .populate(FOLLOWUP_POPULATE)
    )
  );
  const totals = await Promise.all(buckets.map((bucket) => FollowUp.countDocuments({ ...mine, ...bucketFilter(bucket, today) })));
  const drafts = await Consultation.find({ healthWorker: req.user._id, status: 'DRAFT' })
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('patient', PATIENT_BRIEF);

  res.json({
    counts: Object.fromEntries(buckets.map((bucket, i) => [bucket, totals[i]])),
    followUps: Object.fromEntries(buckets.map((bucket, i) => [bucket, lists[i].map((f) => withEffectiveStatus(f, today))])),
    drafts,
  });
}

// GET /api/dashboard/patient
async function patientDashboard(req, res) {
  const today = todayString();
  const patient = req.user.patientProfile;
  const [upcomingAppointments, activeReferrals, followUps, notifications] = await Promise.all([
    Appointment.find({ patient, status: 'BOOKED', date: { $gte: today } }).sort({ date: 1, time: 1 }).limit(10)
      .populate('doctor', 'name').populate('facility', 'name'),
    Referral.find({ patient, status: OPEN_REFERRAL }).populate(REFERRAL_POPULATE),
    FollowUp.find({ patient, status: 'PENDING' }).sort({ dueDate: 1 }).limit(10),
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10),
  ]);
  res.json({
    upcomingAppointments,
    activeReferrals,
    pendingFollowUps: followUps.map((f) => withEffectiveStatus(f, today)),
    notifications,
  });
}

// GET /api/dashboard/admin
async function adminDashboard(req, res) {
  const today = todayString();
  const lastSevenDays = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  const [
    patients, consultations, todaysConsultations, facilities, doctors, healthWorkers,
    referralsByStatus, appointmentsByStatus, followUpsByStatus, perDay, facilityList,
  ] = await Promise.all([
    Patient.countDocuments(),
    Consultation.countDocuments(),
    Consultation.countDocuments({ visitDate: today }),
    Facility.countDocuments(),
    User.countDocuments({ role: 'DOCTOR', isActive: true }),
    User.countDocuments({ role: 'HEALTH_WORKER', isActive: true }),
    countBy(Referral, 'status'),
    countBy(Appointment, 'status'),
    countBy(FollowUp, 'status'),
    Consultation.aggregate([{ $match: { visitDate: { $in: lastSevenDays } } }, { $group: { _id: '$visitDate', count: { $sum: 1 } } }]).then(toCounts),
    Facility.find().sort({ name: 1 }),
  ]);

  // One small set of counts per facility (fine for the handful of facilities in an MVP).
  const facilityStats = await Promise.all(
    facilityList.map(async (facility) => {
      const [doctorCount, workerCount, consultationCount, sent, received] = await Promise.all([
        User.countDocuments({ role: 'DOCTOR', facility: facility._id, isActive: true }),
        User.countDocuments({ role: 'HEALTH_WORKER', facility: facility._id, isActive: true }),
        Consultation.countDocuments({ facility: facility._id }),
        Referral.countDocuments({ referringFacility: facility._id }),
        Referral.countDocuments({ receivingFacility: facility._id }),
      ]);
      return {
        _id: facility._id, name: facility.name, type: facility.type,
        doctors: doctorCount, healthWorkers: workerCount, consultations: consultationCount,
        referralsSent: sent, referralsReceived: received,
      };
    })
  );

  res.json({
    totals: {
      patients, consultations, todaysConsultations, facilities, doctors, healthWorkers,
      pendingReferrals: (referralsByStatus.CREATED || 0) + (referralsByStatus.ACCEPTED || 0) + (referralsByStatus.SCHEDULED || 0),
      completedReferrals: referralsByStatus.COMPLETED || 0,
      pendingFollowUps: followUpsByStatus.PENDING || 0,
      completedFollowUps: followUpsByStatus.COMPLETED || 0,
    },
    referralsByStatus,
    appointmentsByStatus,
    followUpsByStatus,
    consultationsPerDay: lastSevenDays.map((date) => ({ date, count: perDay[date] || 0 })),
    facilityStats,
  });
}

// GET /api/dashboard/audit-logs
async function auditLogs(req, res) {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).populate('user', 'name');
  res.json({ logs });
}

module.exports = { doctorDashboard, healthWorkerDashboard, patientDashboard, adminDashboard, auditLogs };
