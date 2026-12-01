import Referral from '../models/Referral.js';
import Patient from '../models/Patient.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';
import { changeStatus, createReferral as createReferralRecord } from '../services/referralService.js';

const populateReferral = (query) =>
  query
    .populate('patient', 'name dateOfBirth gender phone')
    .populate('referringFacility receivingFacility', 'name type departments')
    .populate('createdBy', 'name');

// Patients may only touch their own referrals.
const assertCanView = async (referral, user) => {
  if (user.role !== ROLES.PATIENT) return;
  const patient = await Patient.findById(referral.patient._id || referral.patient);
  if (String(patient.user) !== String(user._id)) throw new AppError('Not allowed.', 403);
};

// POST /api/referrals
export const createReferral = asyncHandler(async (req, res) => {
  const referral = await createReferralRecord({ data: req.body, user: req.user });
  await logAudit(req, 'CREATE_REFERRAL', 'Referral', referral._id);
  res.status(201).json({ success: true, referral });
});

// GET /api/referrals  ?status=CREATED,ACCEPTED&mine=true&receivingFacility=<id>&patient=<id>
export const listReferrals = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.PATIENT) {
    const patient = await Patient.findOne({ user: req.user._id }).select('_id');
    filter.patient = patient?._id;
  } else if (req.query.patient) {
    filter.patient = req.query.patient;
  }
  if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };
  if (req.query.receivingFacility) filter.receivingFacility = req.query.receivingFacility;
  if (req.query.referringFacility) filter.referringFacility = req.query.referringFacility;
  if (req.query.mine === 'true') filter.createdBy = req.user._id;

  const referrals = await populateReferral(Referral.find(filter).sort({ createdAt: -1 }).limit(100));
  res.json({ success: true, referrals });
});

// GET /api/referrals/:id
export const getReferral = asyncHandler(async (req, res) => {
  const referral = await populateReferral(Referral.findById(req.params.id));
  if (!referral) throw new AppError('Referral not found.', 404);
  await assertCanView(referral, req.user);
  res.json({ success: true, referral });
});

// PATCH /api/referrals/:id/status   body: { status, note? }
export const updateReferralStatus = asyncHandler(async (req, res) => {
  const referral = await Referral.findById(req.params.id);
  if (!referral) throw new AppError('Referral not found.', 404);

  await changeStatus({ referral, newStatus: req.body.status, user: req.user, note: req.body.note });
  await logAudit(req, 'REFERRAL_STATUS', 'Referral', referral._id, `status=${referral.status}`);
  res.json({ success: true, referral });
});
