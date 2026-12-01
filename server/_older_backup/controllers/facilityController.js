import Facility from '../models/Facility.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { asyncHandler, escapeRegex } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';

// POST /api/facilities  (admin)
export const createFacility = asyncHandler(async (req, res) => {
  const facility = await Facility.create(req.body);
  await logAudit(req, 'CREATE_FACILITY', 'Facility', facility._id);
  res.status(201).json({ success: true, facility });
});

// GET /api/facilities  ?type=PHC&q=name
export const listFacilities = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.q) filter.name = new RegExp(escapeRegex(String(req.query.q)), 'i');
  if (req.user.role !== ROLES.ADMIN) filter.isActive = true; // only admins see inactive ones
  const facilities = await Facility.find(filter).sort({ name: 1 });
  res.json({ success: true, facilities });
});

// GET /api/facilities/:id - includes the doctors who work there
export const getFacility = asyncHandler(async (req, res) => {
  const facility = await Facility.findById(req.params.id);
  if (!facility) throw new AppError('Facility not found.', 404);
  const doctors = await User.find({ facility: facility._id, role: ROLES.DOCTOR, isActive: true }).select('name');
  res.json({ success: true, facility: { ...facility.toObject(), doctors } });
});

// PUT /api/facilities/:id  (admin)
export const updateFacility = asyncHandler(async (req, res) => {
  const facility = await Facility.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!facility) throw new AppError('Facility not found.', 404);
  await logAudit(req, 'UPDATE_FACILITY', 'Facility', facility._id);
  res.json({ success: true, facility });
});
