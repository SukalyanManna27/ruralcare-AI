const Appointment = require('../models/Appointment');
const Referral = require('../models/Referral');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { getFreeSlots } = require('../services/appointmentService');
const { notifyPatient } = require('../services/notificationService');
const { audit } = require('../services/auditService');

const POPULATE = [
  { path: 'patient', select: 'name patientCode' },
  { path: 'doctor', select: 'name' },
  { path: 'facility', select: 'name' },
];

// GET /api/appointments/slots?doctorId=&date=YYYY-MM-DD
async function listSlots(req, res) {
  const { doctorId, date } = req.query;
  if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new ApiError(400, 'doctorId and date (YYYY-MM-DD) are required');
  res.json({ slots: await getFreeSlots(doctorId, date) });
}

// POST /api/appointments
async function createAppointment(req, res) {
  const { doctorId, date, time, type, referralId, reason } = req.body;

  // A patient can only book for themselves. Staff must say which patient.
  const patientId = req.user.role === 'PATIENT' ? req.user.patientProfile : req.body.patientId;
  if (!patientId) throw new ApiError(400, 'patientId is required');

  const doctor = await User.findOne({ _id: doctorId, role: 'DOCTOR', isActive: true });
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  if (!doctor.facility) throw new ApiError(400, 'This doctor has no facility assigned');

  // The slot must be one the server itself calculated as free.
  const freeSlots = await getFreeSlots(doctorId, date);
  if (!freeSlots.includes(time)) throw new ApiError(409, 'That time is no longer available. Please choose another.');

  let referral;
  if (referralId) {
    referral = await Referral.findById(referralId);
    if (!referral) throw new ApiError(404, 'Referral not found');
    if (String(referral.patient) !== String(patientId)) throw new ApiError(400, 'Referral belongs to a different patient');
    if (referral.status !== 'ACCEPTED') throw new ApiError(400, 'The referral must be accepted before it can be scheduled');
    if (String(referral.receivingFacility) !== String(doctor.facility)) {
      throw new ApiError(400, 'Choose a doctor at the receiving facility');
    }
  }

  // The unique index in the Appointment model stops two people taking the same slot at once.
  const appointment = await Appointment.create({
    patient: patientId,
    doctor: doctor._id,
    facility: doctor.facility,
    date,
    time,
    type: referral ? 'REFERRAL' : type,
    referral: referral?._id,
    reason,
    bookedBy: req.user._id,
  });

  if (referral) {
    referral.status = 'SCHEDULED';
    referral.appointment = appointment._id;
    referral.statusHistory.push({ status: 'SCHEDULED', changedBy: req.user._id, changedAt: new Date() });
    await referral.save();
  }

  await notifyPatient(patientId, 'Appointment booked', `Your appointment is on ${date} at ${time}.`);
  await audit(req, 'BOOK_APPOINTMENT', 'Appointment', appointment._id);
  res.status(201).json({ appointment });
}

// GET /api/appointments?status=
async function listAppointments(req, res) {
  const filter = {};
  const { role, _id, facility, patientProfile } = req.user;
  if (role === 'PATIENT') filter.patient = patientProfile;
  else if (role === 'DOCTOR') filter.doctor = _id;
  else if (role === 'HEALTH_WORKER') filter.$or = [{ bookedBy: _id }, ...(facility ? [{ facility }] : [])];
  if (req.query.status) filter.status = req.query.status;

  const appointments = await Appointment.find(filter).sort({ date: 1, time: 1 }).limit(100).populate(POPULATE);
  res.json({ appointments });
}

// PATCH /api/appointments/:id  { status }
async function updateAppointment(req, res) {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (appointment.status !== 'BOOKED') throw new ApiError(400, 'Only booked appointments can be changed');

  const { role, _id, facility, patientProfile } = req.user;
  const { status } = req.body;
  const allowed =
    role === 'ADMIN' ||
    (role === 'PATIENT' && String(appointment.patient) === String(patientProfile) && status === 'CANCELLED') ||
    (role === 'DOCTOR' && String(appointment.doctor) === String(_id)) ||
    (role === 'HEALTH_WORKER' && (String(appointment.bookedBy) === String(_id) || (facility && String(appointment.facility) === String(facility))));
  if (!allowed) throw new ApiError(403, 'You cannot change this appointment');

  appointment.status = status;
  await appointment.save();

  // If a referral appointment falls through, the referral goes back to ACCEPTED so it can be re-booked.
  if (status !== 'COMPLETED' && appointment.referral) {
    const referral = await Referral.findById(appointment.referral);
    if (referral && referral.status === 'SCHEDULED') {
      referral.status = 'ACCEPTED';
      referral.appointment = undefined;
      referral.statusHistory.push({ status: 'ACCEPTED', changedBy: _id, changedAt: new Date(), note: `Appointment ${status.toLowerCase()}` });
      await referral.save();
    }
  }

  await audit(req, `APPOINTMENT_${status}`, 'Appointment', appointment._id);
  res.json({ appointment });
}

module.exports = { listSlots, createAppointment, listAppointments, updateAppointment };
