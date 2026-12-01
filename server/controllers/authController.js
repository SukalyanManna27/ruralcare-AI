const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');
const ApiError = require('../utils/ApiError');
const { audit } = require('../services/auditService');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
}

// POST /api/auth/register  (public, patients only)
async function register(req, res) {
  const { name, email, password, phone, dateOfBirth, gender, patientCode } = req.body;

  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');

  let patient;
  if (patientCode) {
    // Link to a record a health worker already created. Code AND date of birth must match.
    patient = await Patient.findOne({ patientCode: patientCode.toUpperCase(), dateOfBirth: new Date(dateOfBirth) });
    const alreadyLinked = patient && (await User.exists({ patientProfile: patient._id }));
    if (!patient || alreadyLinked) {
      // One generic message so nobody can use this form to discover which codes exist.
      throw new ApiError(400, 'We could not match that patient code and date of birth');
    }
  } else {
    patient = await Patient.create({ name, dateOfBirth, gender, phone });
  }

  const user = await User.create({ name, email, password, phone, role: 'PATIENT', patientProfile: patient._id });
  req.user = user;
  await audit(req, 'REGISTER', 'User', user._id);
  res.status(201).json({ token: signToken(user._id), user });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password').populate('facility', 'name type');

  // Same message for "no such email" and "wrong password" so attackers learn nothing.
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Incorrect email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');

  req.user = user;
  await audit(req, 'LOGIN', 'User', user._id);
  res.json({ token: signToken(user._id), user }); // password is removed below by toJSON
}

// GET /api/auth/me
async function getMe(req, res) {
  const user = await User.findById(req.user._id).populate('facility', 'name type');
  res.json({ user });
}

module.exports = { register, login, getMe };
