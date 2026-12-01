import Referral from '../models/Referral.js';
import Patient from '../models/Patient.js';
import Facility from '../models/Facility.js';
import Consultation from '../models/Consultation.js';
import AppError from '../utils/AppError.js';
import { REFERRAL_TRANSITIONS } from '../utils/constants.js';
import { notifyFacilityStaff, notifyPatient } from './notificationService.js';

// All referral business rules live here. Nothing here uses AI.

export const createReferral = async ({ data, user }) => {
  const patient = await Patient.findById(data.patientId);
  if (!patient) throw new AppError('Patient not found.', 404);

  // Facilities and departments must be real records in our database.
  const receiving = await Facility.findById(data.receivingFacility);
  if (!receiving || !receiving.isActive) throw new AppError('Receiving facility not found.', 404);
  if (!receiving.departments.includes(data.department)) {
    throw new AppError(`${receiving.name} does not list the department "${data.department}".`, 400);
  }

  const referringId = data.referringFacility || user.facility;
  if (!referringId) {
    throw new AppError('Choose a referring facility (your account has no facility).', 400);
  }
  const referring = await Facility.findById(referringId);
  if (!referring) throw new AppError('Referring facility not found.', 404);
  if (String(referring._id) === String(receiving._id)) {
    throw new AppError('Referring and receiving facility must be different.', 400);
  }

  if (data.consultationId) {
    const consultation = await Consultation.findById(data.consultationId);
    if (!consultation || String(consultation.patient) !== String(patient._id)) {
      throw new AppError('Consultation not found for this patient.', 404);
    }
  }

  const referral = await Referral.create({
    patient: patient._id,
    consultation: data.consultationId,
    referringFacility: referring._id,
    receivingFacility: receiving._id,
    department: data.department,
    reason: data.reason,
    priority: data.priority || 'NORMAL',
    notes: data.notes,
    status: 'CREATED',
    createdBy: user._id,
    statusHistory: [{ status: 'CREATED', changedBy: user._id }],
  });

  await notifyPatient(
    patient._id,
    `You have been referred to ${receiving.name} (${data.department}).`,
    'REFERRAL'
  );
  await notifyFacilityStaff(
    receiving._id,
    `New referral received for ${data.department} from ${referring.name}.`,
    'REFERRAL',
    user._id
  );

  return referral;
};

// Saves the new status, records it in history, and tells the patient.
const applyStatus = async (referral, newStatus, user, note) => {
  referral.status = newStatus;
  referral.statusHistory.push({ status: newStatus, changedBy: user._id, note });
  await referral.save();
  await notifyPatient(referral.patient, `Your referral is now ${newStatus.toLowerCase()}.`, 'REFERRAL');
  return referral;
};

// Used by the PATCH /referrals/:id/status route.
export const changeStatus = async ({ referral, newStatus, user, note }) => {
  const allowed = REFERRAL_TRANSITIONS[referral.status];
  if (!allowed.includes(newStatus)) {
    throw new AppError(`A ${referral.status} referral cannot become ${newStatus}.`, 409);
  }
  if (newStatus === 'SCHEDULED') {
    throw new AppError('Book an appointment to schedule this referral.', 400);
  }
  return applyStatus(referral, newStatus, user, note);
};

// Called by the appointment code when a referral appointment is booked/cancelled.
export const markScheduled = (referral, user) =>
  applyStatus(referral, 'SCHEDULED', user, 'Appointment booked');

export const revertToAccepted = (referral, user) =>
  applyStatus(referral, 'ACCEPTED', user, 'Appointment cancelled');
