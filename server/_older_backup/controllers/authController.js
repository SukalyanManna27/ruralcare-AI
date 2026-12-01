import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });

// The user data the frontend is allowed to see (never the password hash).
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  facility: user.facility,
});

// POST /api/auth/register  (public)
// Only patients can register themselves. Staff accounts are created by an admin.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, dateOfBirth, gender, phone, address } = req.body;

  const user = await User.create({ name, email, password, phone, role: ROLES.PATIENT });
  try {
    await Patient.create({ user: user._id, name, dateOfBirth, gender, phone, address });
  } catch (error) {
    await User.findByIdAndDelete(user._id); // do not leave a login without a patient profile
    throw error;
  }

  req.user = user;
  await logAudit(req, 'REGISTER_PATIENT', 'User', user._id);
  res.status(201).json({ success: true, token: signToken(user._id), user: publicUser(user) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // The password field is hidden by default, so we ask for it explicitly here.
  const user = await User.findOne({ email }).select('+password');
  const passwordOk = user && (await user.matchPassword(password));
  if (!passwordOk) throw new AppError('Incorrect email or password.', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated.', 403);

  req.user = user;
  await logAudit(req, 'LOGIN', 'User', user._id);
  res.json({ success: true, token: signToken(user._id), user: publicUser(user) });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('facility', 'name type');
  const response = { ...publicUser(user), facility: user.facility };
  if (user.role === ROLES.PATIENT) {
    const patient = await Patient.findOne({ user: user._id }).select('_id');
    response.patientId = patient?._id;
  }
  res.json({ success: true, user: response });
});
