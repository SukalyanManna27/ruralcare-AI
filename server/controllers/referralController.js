const Consultation = require('../models/Consultation');
const Facility = require('../models/Facility');
const Patient = require('../models/Patient');
const ApiError = require('../utils/ApiError');
const { assertCanAccessPatient } = require('../services/patientService');
const { notifyPatient } = require('../services/notificationService');
const { audit } = require('../services/auditService');
const { Referral, canTransition, canManageReferral, referralScope, syncAppointment, POPULATE } = require('../services/referralService');

// POST /api/referrals  (doctor or health worker)
async function createReferral(req, res) {
  const { patientId, consultationId, receivingFacilityId, department, reason, priority, notes } = req.body;

  await assertCanAccessPatient(req.user, patientId);
  if (!(await Patient.exists({ _id: patientId }))) throw new ApiError(404, 'Patient not found');

  let referringFacility = req.user.facility;
  if (consultationId) {
    const consultation = await Consultation.findOne({ _id: consultationId, patient: patientId });
    if (!consultation) throw new ApiError(404, 'Consultation not found for this patient');
    referringFacility = consultation.facility || referringFacility;
  }
  if (!referringFacility) throw new ApiError(400, 'Your account has no facility assigned. Ask an administrator to set one.');

  // Receiving facility and department must exist in OUR database. Nothing is invented.
  const receiving = await Facility.findOne({ _id: receivingFacilityId, isActive: true });
  if (!receiving) throw new ApiError(404, 'Receiving facility not found');
  if (String(receiving._id) === String(referringFacility)) throw new ApiError(400, 'Choose a different facility');
  const matchedDepartment = receiving.departments.find((d) => d.toLowerCase() === department.toLowerCase());
  if (!matchedDepartment) throw new ApiError(400, `${receiving.name} has no department called "${department}"`);

  const referral = await Referral.create({
    patient: patientId,
    consultation: consultationId,
    referringFacility,
    receivingFacility: receiving._id,
    department: matchedDepartment,
    reason,
    priority,
    notes,
    createdBy: req.user._id,
    statusHistory: [{ status: 'CREATED', changedBy: req.user._id, changedAt: new Date() }],
  });

  await notifyPatient(patientId, 'New referral', `You have been referred to ${receiving.name}.`);
  await audit(req, 'CREATE_REFERRAL', 'Referral', referral._id);
  res.status(201).json({ referral });
}

// GET /api/referrals?status=
async function listReferrals(req, res) {
  const filter = referralScope(req.user);
  if (req.query.status) filter.status = req.query.status;
  const referrals = await Referral.find(filter).sort({ createdAt: -1 }).limit(100).populate(POPULATE);
  res.json({ referrals });
}

// GET /api/referrals/:id
async function getReferral(req, res) {
  const referral = await Referral.findOne({ _id: req.params.id, ...referralScope(req.user) }).populate(POPULATE);
  if (!referral) throw new ApiError(404, 'Referral not found');
  res.json({ referral });
}

// PATCH /api/referrals/:id/status
async function updateReferralStatus(req, res) {
  const { status, note } = req.body;
  const referral = await Referral.findOne({ _id: req.params.id, ...referralScope(req.user) });
  if (!referral) throw new ApiError(404, 'Referral not found');

  if (status === 'SCHEDULED') throw new ApiError(400, 'Book an appointment to schedule a referral');
  if (!canTransition(referral.status, status)) {
    throw new ApiError(400, `A referral that is ${referral.status.toLowerCase()} cannot become ${status.toLowerCase()}`);
  }
  if (!canManageReferral(req.user, referral, status)) {
    throw new ApiError(403, 'Only staff of the receiving facility can do this');
  }

  referral.status = status;
  referral.statusHistory.push({ status, changedBy: req.user._id, changedAt: new Date(), note });
  await referral.save();
  await syncAppointment(referral, status);

  await notifyPatient(referral.patient, 'Referral update', `Your referral is now ${status.toLowerCase()}.`);
  await audit(req, `REFERRAL_${status}`, 'Referral', referral._id);
  await referral.populate(POPULATE);
  res.json({ referral });
}

module.exports = { createReferral, listReferrals, getReferral, updateReferralStatus };
