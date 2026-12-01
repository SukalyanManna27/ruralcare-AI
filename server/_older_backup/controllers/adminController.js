import Patient from '../models/Patient.js';
import Consultation from '../models/Consultation.js';
import Referral from '../models/Referral.js';
import Appointment from '../models/Appointment.js';
import FollowUp from '../models/FollowUp.js';
import Facility from '../models/Facility.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, startOfToday, toDateKey } from '../utils/helpers.js';
import {
  APPOINTMENT_STATUSES,
  FOLLOWUP_STATUSES,
  OPEN_REFERRAL_STATUSES,
  REFERRAL_STATUSES,
  ROLES,
} from '../utils/constants.js';
import { refreshOverdue } from '../services/followUpService.js';

// Turns [{ _id: 'BOOKED', count: 3 }] into { BOOKED: 3, COMPLETED: 0, ... } so every status is present.
const toStatusCounts = (rows, allStatuses) => {
  const counts = Object.fromEntries(allStatuses.map((status) => [status, 0]));
  rows.forEach((row) => {
    counts[row._id] = row.count;
  });
  return counts;
};

const countBy = (Model, field) => Model.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);

// Consultations per day for the last 7 days (including today).
const lastSevenDays = async () => {
  const start = startOfToday();
  start.setDate(start.getDate() - 6);
  const consultations = await Consultation.find({ createdAt: { $gte: start } }).select('createdAt');

  const days = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    days.push({ date: toDateKey(day), count: 0 });
  }
  consultations.forEach((item) => {
    const entry = days.find((day) => day.date === toDateKey(item.createdAt));
    if (entry) entry.count += 1;
  });
  return days;
};

// Per-facility numbers for the "facility monitoring" table.
const facilityBreakdown = async () => {
  const [facilities, visits, received, sent, doctors] = await Promise.all([
    Facility.find().sort({ name: 1 }),
    countBy(Consultation, 'facility'),
    countBy(Referral, 'receivingFacility'),
    countBy(Referral, 'referringFacility'),
    User.aggregate([
      { $match: { role: ROLES.DOCTOR, isActive: true, facility: { $exists: true } } },
      { $group: { _id: '$facility', count: { $sum: 1 } } },
    ]),
  ]);
  const lookup = (rows, id) => rows.find((row) => String(row._id) === String(id))?.count || 0;

  return facilities.map((facility) => ({
    id: facility._id,
    name: facility.name,
    type: facility.type,
    isActive: facility.isActive,
    doctors: lookup(doctors, facility._id),
    consultations: lookup(visits, facility._id),
    referralsReceived: lookup(received, facility._id),
    referralsSent: lookup(sent, facility._id),
  }));
};

// GET /api/admin/stats
export const getStats = asyncHandler(async (req, res) => {
  await refreshOverdue();

  const [
    totalPatients,
    totalConsultations,
    todaysConsultations,
    pendingReferrals,
    completedReferrals,
    pendingFollowUps,
    completedFollowUps,
    registeredFacilities,
    registeredDoctors,
    referralRows,
    appointmentRows,
    followUpRows,
    consultationsByDay,
    facilities,
  ] = await Promise.all([
    Patient.countDocuments(),
    Consultation.countDocuments(),
    Consultation.countDocuments({ createdAt: { $gte: startOfToday() } }),
    Referral.countDocuments({ status: { $in: OPEN_REFERRAL_STATUSES } }),
    Referral.countDocuments({ status: 'COMPLETED' }),
    FollowUp.countDocuments({ status: { $in: ['PENDING', 'OVERDUE'] } }),
    FollowUp.countDocuments({ status: 'COMPLETED' }),
    Facility.countDocuments({ isActive: true }),
    User.countDocuments({ role: ROLES.DOCTOR, isActive: true }),
    countBy(Referral, 'status'),
    countBy(Appointment, 'status'),
    countBy(FollowUp, 'status'),
    lastSevenDays(),
    facilityBreakdown(),
  ]);

  res.json({
    success: true,
    totals: {
      totalPatients,
      totalConsultations,
      todaysConsultations,
      pendingReferrals,
      completedReferrals,
      pendingFollowUps,
      completedFollowUps,
      registeredFacilities,
      registeredDoctors,
    },
    referralsByStatus: toStatusCounts(referralRows, REFERRAL_STATUSES),
    appointmentsByStatus: toStatusCounts(appointmentRows, APPOINTMENT_STATUSES),
    followUpsByStatus: toStatusCounts(followUpRows, FOLLOWUP_STATUSES),
    consultationsByDay,
    facilities,
  });
});

// GET /api/admin/audit-logs  ?limit=50
export const getAuditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).populate('user', 'name');
  res.json({ success: true, logs });
});
