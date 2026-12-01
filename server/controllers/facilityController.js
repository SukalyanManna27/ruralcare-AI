const Facility = require('../models/Facility');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { escapeRegex } = require('../utils/helpers');
const { audit } = require('../services/auditService');

// GET /api/facilities?active=true&type=PHC&search=text
async function listFacilities(req, res) {
  const filter = {};
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.search) filter.name = new RegExp(escapeRegex(req.query.search), 'i');
  const facilities = await Facility.find(filter).sort({ name: 1 });
  res.json({ facilities });
}

// GET /api/facilities/:id  -> the facility plus its doctors (from the users collection)
async function getFacility(req, res) {
  const facility = await Facility.findById(req.params.id);
  if (!facility) throw new ApiError(404, 'Facility not found');
  const doctors = await User.find({ role: 'DOCTOR', isActive: true, facility: facility._id })
    .select('name specialization facility')
    .sort({ name: 1 });
  res.json({ facility, doctors });
}

async function createFacility(req, res) {
  const facility = await Facility.create(req.body);
  await audit(req, 'CREATE_FACILITY', 'Facility', facility._id);
  res.status(201).json({ facility });
}

async function updateFacility(req, res) {
  const facility = await Facility.findById(req.params.id);
  if (!facility) throw new ApiError(404, 'Facility not found');
  facility.set(req.body);
  await facility.save();
  await audit(req, 'UPDATE_FACILITY', 'Facility', facility._id);
  res.json({ facility });
}

module.exports = { listFacilities, getFacility, createFacility, updateFacility };
