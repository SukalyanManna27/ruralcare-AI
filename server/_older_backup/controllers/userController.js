import User from '../models/User.js';
import Facility from '../models/Facility.js';
import AppError from '../utils/AppError.js';
import { asyncHandler, escapeRegex } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';

// Doctors and health workers must belong to a facility.
const rolesNeedingFacility = [ROLES.DOCTOR, ROLES.HEALTH_WORKER];

const assertFacilityExists = async (facilityId) => {
  if (!(await Facility.exists({ _id: facilityId }))) throw new AppError('Facility not found.', 404);
};

// GET /api/users  (admin)  ?role=doctor&q=name
export const listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    const pattern = new RegExp(escapeRegex(String(req.query.q)), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  const users = await User.find(filter).populate('facility', 'name').sort({ createdAt: -1 });
  res.json({ success: true, users });
});

// GET /api/users/directory  (staff)  ?role=doctor&facility=<id>
// A small list for dropdowns (choose a doctor, choose a health worker).
export const directory = asyncHandler(async (req, res) => {
  const filter = { isActive: true, role: { $in: [ROLES.DOCTOR, ROLES.HEALTH_WORKER] } };
  if (req.query.role) filter.role = req.query.role;
  if (req.query.facility) filter.facility = req.query.facility;
  const users = await User.find(filter).select('name role facility').populate('facility', 'name');
  res.json({ success: true, users });
});

// POST /api/users  (admin) - creates doctors, health workers and admins
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, facility } = req.body;
  if (rolesNeedingFacility.includes(role) && !facility) {
    throw new AppError('Doctors and health workers must be assigned to a facility.', 400);
  }
  if (facility) await assertFacilityExists(facility);

  const user = await User.create({ name, email, password, role, phone, facility });
  await logAudit(req, 'CREATE_USER', 'User', user._id, `role=${role}`);
  const saved = await User.findById(user._id).populate('facility', 'name');
  res.status(201).json({ success: true, user: saved });
});

// PUT /api/users/:id  (admin)
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === ROLES.PATIENT) throw new AppError('Patient accounts are not managed here.', 400);

  const { name, phone, facility, isActive, password } = req.body;
  if (isActive === false && String(user._id) === String(req.user._id)) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }
  if (facility) await assertFacilityExists(facility);

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (facility !== undefined) user.facility = facility || undefined;
  if (isActive !== undefined) user.isActive = isActive;
  if (password) user.password = password; // hashed automatically on save
  await user.save();

  await logAudit(req, 'UPDATE_USER', 'User', user._id);
  const saved = await User.findById(user._id).populate('facility', 'name');
  res.json({ success: true, user: saved });
});
