const User = require('../models/User');
const Facility = require('../models/Facility');
const ApiError = require('../utils/ApiError');
const { escapeRegex } = require('../utils/helpers');
const { audit } = require('../services/auditService');

// GET /api/users  (admin)
async function listUsers(req, res) {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  const users = await User.find(filter).populate('facility', 'name').sort({ role: 1, name: 1 }).limit(300);
  res.json({ users });
}

// POST /api/users  (admin creates staff accounts)
async function createUser(req, res) {
  if (req.body.facility && !(await Facility.exists({ _id: req.body.facility }))) {
    throw new ApiError(400, 'Selected facility does not exist');
  }
  const user = await User.create(req.body);
  await audit(req, 'CREATE_USER', 'User', user._id);
  res.status(201).json({ user });
}

// PUT /api/users/:id  (admin)
async function updateUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (String(user._id) === String(req.user._id) && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }
  user.set(req.body); // validator already removed any field we do not allow
  await user.save();
  await audit(req, 'UPDATE_USER', 'User', user._id);
  res.json({ user });
}

// PUT /api/users/:id/availability  (the doctor themself, or an admin)
async function updateAvailability(req, res) {
  const isSelf = String(req.params.id) === String(req.user._id);
  if (!isSelf && req.user.role !== 'ADMIN') throw new ApiError(403, 'You can only change your own availability');

  const doctor = await User.findOne({ _id: req.params.id, role: 'DOCTOR' });
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  doctor.availability = req.body.availability;
  await doctor.save();
  await audit(req, 'UPDATE_AVAILABILITY', 'User', doctor._id);
  res.json({ user: doctor });
}

// GET /api/users/staff?role=DOCTOR|HEALTH_WORKER[&facility=id]
// A short list for dropdowns. Only safe fields are returned.
async function listStaff(req, res) {
  const { role, facility } = req.query;
  if (!['DOCTOR', 'HEALTH_WORKER'].includes(role)) throw new ApiError(400, 'role must be DOCTOR or HEALTH_WORKER');
  if (req.user.role === 'PATIENT' && role !== 'DOCTOR') throw new ApiError(403, 'Not allowed');

  const filter = { role, isActive: true };
  if (facility) filter.facility = facility;
  const users = await User.find(filter).select('name specialization facility').populate('facility', 'name').sort({ name: 1 });
  res.json({ users });
}

module.exports = { listUsers, createUser, updateUser, updateAvailability, listStaff };
