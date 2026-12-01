import Appointment from '../models/Appointment.js';
import Slot from '../models/Slot.js';
import Patient from '../models/Patient.js';
import Referral from '../models/Referral.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { asyncHandler, toDateKey } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';
import { markScheduled, revertToAccepted } from '../services/referralService.js';
import { notifyPatient } from '../services/notificationService.js';

// ---------- Slots (the times a doctor makes available) ----------

// POST /api/appointments/slots   body: { date, times: ["09:00","09:30"], doctorId? }
// A doctor creates slots for themselves. An admin must say which doctor.
export const createSlots = asyncHandler(async (req, res) => {
  const { date, times } = req.body;
  const doctorId = req.user.role === ROLES.DOCTOR ? req.user._id : req.body.doctorId;
  const doctor = await User.findOne({ _id: doctorId, role: ROLES.DOCTOR, isActive: true });
  if (!doctor) throw new AppError('Doctor not found.', 404);
  if (!doctor.facility) throw new AppError('This doctor is not assigned to a facility.', 400);
  if (date < toDateKey(new Date())) throw new AppError('You cannot create slots in the past.', 400);

  // upsert = "create if it does not exist yet", so repeating the request is harmless.
  await Slot.bulkWrite(
    [...new Set(times)].map((time) => ({
      updateOne: {
        filter: { doctor: doctor._id, date, startTime: time },
        update: { $setOnInsert: { facility: doctor.facility, isBooked: false } },
        upsert: true,
      },
    }))
  );

  await logAudit(req, 'CREATE_SLOTS', 'Slot', undefined, `doctor=${doctor._id} date=${date}`);
  const slots = await Slot.find({ doctor: doctor._id, date }).sort({ startTime: 1 });
  res.status(201).json({ success: true, slots });
});

// GET /api/appointments/slots  ?facility=&doctor=&date=&available=false
// By default only future, unbooked slots are returned.
export const listSlots = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.facility) filter.facility = req.query.facility;
  if (req.query.doctor) filter.doctor = req.query.doctor;
  if (req.query.date) filter.date = req.query.date;
  else filter.date = { $gte: toDateKey(new Date()) };
  if (req.query.available !== 'false') filter.isBooked = false;

  const slots = await Slot.find(filter)
    .sort({ date: 1, startTime: 1 })
    .limit(200)
    .populate('doctor', 'name')
    .populate('facility', 'name');
  res.json({ success: true, slots });
});

// DELETE /api/appointments/slots/:id
export const deleteSlot = asyncHandler(async (req, res) => {
  const slot = await Slot.findById(req.params.id);
  if (!slot) throw new AppError('Slot not found.', 404);
  const ownsSlot = String(slot.doctor) === String(req.user._id);
  if (req.user.role !== ROLES.ADMIN && !ownsSlot) throw new AppError('Not allowed.', 403);
  if (slot.isBooked) throw new AppError('This slot is booked. Cancel the appointment first.', 409);
  await slot.deleteOne();
  res.json({ success: true });
});

// ---------- Appointments ----------

const populateAppointment = (query) =>
  query
    .populate('patient', 'name phone')
    .populate('doctor', 'name')
    .populate('facility', 'name')
    .populate('referral', 'department status');

// POST /api/appointments   body: { slotId, patientId, type?, referralId?, notes? }
export const bookAppointment = asyncHandler(async (req, res) => {
  const { slotId, referralId, notes } = req.body;

  // A patient can only book for themselves.
  let patientId = req.body.patientId;
  if (req.user.role === ROLES.PATIENT) {
    const own = await Patient.findOne({ user: req.user._id }).select('_id');
    patientId = own?._id;
  }
  const patient = await Patient.findById(patientId);
  if (!patient) throw new AppError('Patient not found.', 404);

  // If this books a referral, the referral must be accepted first, and the slot must be
  // at the facility the patient was referred to.
  let referral = null;
  if (referralId) {
    referral = await Referral.findById(referralId);
    if (!referral || String(referral.patient) !== String(patient._id)) {
      throw new AppError('Referral not found for this patient.', 404);
    }
    if (referral.status !== 'ACCEPTED') {
      throw new AppError('The referral must be ACCEPTED before an appointment can be booked.', 409);
    }
  }

  // Claim the slot in ONE database step. If two people try at the same moment,
  // only one update matches isBooked:false, so a slot can never be double-booked.
  const slot = await Slot.findOneAndUpdate({ _id: slotId, isBooked: false }, { isBooked: true }, { new: true });
  if (!slot) throw new AppError('That slot is no longer available.', 409);

  if (referral && String(referral.receivingFacility) !== String(slot.facility)) {
    await Slot.findByIdAndUpdate(slot._id, { isBooked: false }); // release it again
    throw new AppError('Choose a slot at the facility the patient was referred to.', 400);
  }

  let appointment;
  try {
    appointment = await Appointment.create({
      patient: patient._id,
      doctor: slot.doctor,
      facility: slot.facility,
      slot: slot._id,
      referral: referral?._id,
      date: slot.date,
      time: slot.startTime,
      type: referral ? 'REFERRAL' : req.body.type || 'CONSULTATION',
      notes,
      bookedBy: req.user._id,
    });
  } catch (error) {
    await Slot.findByIdAndUpdate(slot._id, { isBooked: false });
    throw error;
  }
  await Slot.findByIdAndUpdate(slot._id, { appointment: appointment._id });

  if (referral) await markScheduled(referral, req.user);
  await notifyPatient(patient._id, `Appointment booked for ${slot.date} at ${slot.startTime}.`, 'APPOINTMENT');
  await logAudit(req, 'BOOK_APPOINTMENT', 'Appointment', appointment._id);

  const saved = await populateAppointment(Appointment.findById(appointment._id));
  res.status(201).json({ success: true, appointment: saved });
});

// GET /api/appointments  ?status=&date=&patient=&facility=&upcoming=true
export const listAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.PATIENT) {
    const own = await Patient.findOne({ user: req.user._id }).select('_id');
    filter.patient = own?._id;
  } else {
    if (req.user.role === ROLES.DOCTOR) filter.doctor = req.user._id; // doctors see their own
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.facility) filter.facility = req.query.facility;
  }
  if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };
  if (req.query.date) filter.date = req.query.date;
  if (req.query.upcoming === 'true') {
    filter.status = 'BOOKED';
    filter.date = { $gte: toDateKey(new Date()) };
  }

  const appointments = await populateAppointment(
    Appointment.find(filter).sort({ date: 1, time: 1 }).limit(200)
  );
  res.json({ success: true, appointments });
});

// PATCH /api/appointments/:id   body: { status }
export const updateAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw new AppError('Appointment not found.', 404);
  const { status } = req.body;

  if (req.user.role === ROLES.PATIENT) {
    const own = await Patient.findOne({ user: req.user._id }).select('_id');
    if (String(own?._id) !== String(appointment.patient)) throw new AppError('Not allowed.', 403);
    if (status !== 'CANCELLED') throw new AppError('Patients can only cancel appointments.', 403);
  }
  if (appointment.status !== 'BOOKED') {
    throw new AppError(`This appointment is already ${appointment.status}.`, 409);
  }

  appointment.status = status;
  await appointment.save();

  if (status === 'CANCELLED') {
    // Free the slot so somebody else can book it.
    await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false, $unset: { appointment: 1 } });
    if (appointment.referral) {
      const referral = await Referral.findById(appointment.referral);
      if (referral?.status === 'SCHEDULED') await revertToAccepted(referral, req.user);
    }
  }

  await logAudit(req, 'UPDATE_APPOINTMENT', 'Appointment', appointment._id, `status=${status}`);
  res.json({ success: true, appointment });
});
