import Patient from '../models/Patient.js';
import User from '../models/User.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Consultation from '../models/Consultation.js';
import Referral from '../models/Referral.js';
import FollowUp from '../models/FollowUp.js';
import Appointment from '../models/Appointment.js';
import AppError from '../utils/AppError.js';
import { asyncHandler, escapeRegex } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';
import { refreshOverdue } from '../services/followUpService.js';

// Fields a client is allowed to set on a patient. Anything else in the body is ignored.
const pickPatientFields = (body) => {
  const fields = ['name', 'dateOfBirth', 'gender', 'phone', 'address', 'bloodGroup', 'allergies', 'currentMedications'];
  return Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
};

// POST /api/patients
export const createPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.create({
    ...pickPatientFields(req.body),
    registeredFacility: req.user.facility,
    createdBy: req.user._id,
  });
  await logAudit(req, 'CREATE_PATIENT', 'Patient', patient._id);
  res.status(201).json({ success: true, patient });
});

// GET /api/patients  ?q=name-or-phone
export const listPatients = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.q) {
    const pattern = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    filter.$or = [{ name: pattern }, { phone: pattern }];
  }
  const patients = await Patient.find(filter).sort({ name: 1 }).limit(50);
  res.json({ success: true, patients });
});

// GET /api/patients/me  (patient role) - the logged-in patient's own profile
export const getMyPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new AppError('No patient profile is linked to this account.', 404);
  res.json({ success: true, patient });
});

// GET /api/patients/:id   (access already checked by loadPatientWithAccess)
export const getPatient = asyncHandler(async (req, res) => {
  if (req.user.role !== ROLES.PATIENT) {
    await logAudit(req, 'VIEW_PATIENT', 'Patient', req.patient._id);
  }
  res.json({ success: true, patient: req.patient });
});

// PUT /api/patients/:id
export const updatePatient = asyncHandler(async (req, res) => {
  Object.assign(req.patient, pickPatientFields(req.body));
  await req.patient.save();
  await logAudit(req, 'UPDATE_PATIENT', 'Patient', req.patient._id);
  res.json({ success: true, patient: req.patient });
});

// GET /api/patients/:id/history
// Everything about one patient in a single response: the "original record".
export const getPatientHistory = asyncHandler(async (req, res) => {
  const patientId = req.patient._id;
  const viewerIsPatient = req.user.role === ROLES.PATIENT;
  await refreshOverdue();

  const consultationQuery = Consultation.find({ patient: patientId })
    .sort({ createdAt: -1 })
    .populate('doctor healthWorker', 'name');
  // Patients do not see the AI decision-support output meant for professionals.
  if (viewerIsPatient) consultationQuery.select('-aiAssessment');

  const [records, consultations, referrals, followUps, appointments] = await Promise.all([
    MedicalRecord.find({ patient: patientId }).sort({ recordDate: -1 }).populate('addedBy', 'name'),
    consultationQuery,
    Referral.find({ patient: patientId })
      .sort({ createdAt: -1 })
      .populate('referringFacility receivingFacility', 'name type'),
    FollowUp.find({ patient: patientId }).sort({ followUpDate: 1 }).populate('assignedHealthWorker doctor', 'name'),
    Appointment.find({ patient: patientId }).sort({ date: -1, time: -1 }).populate('doctor facility', 'name'),
  ]);

  if (!viewerIsPatient) await logAudit(req, 'VIEW_PATIENT_HISTORY', 'Patient', patientId);
  res.json({
    success: true,
    patient: req.patient,
    records,
    consultations,
    referrals,
    followUps,
    appointments,
  });
});

// POST /api/patients/:id/records  - add a condition, report, vaccination...
export const addMedicalRecord = asyncHandler(async (req, res) => {
  const { recordType, title, description, recordDate } = req.body;
  const record = await MedicalRecord.create({
    patient: req.patient._id,
    recordType,
    title,
    description,
    recordDate,
    addedBy: req.user._id,
  });
  await logAudit(req, 'ADD_MEDICAL_RECORD', 'MedicalRecord', record._id);
  res.status(201).json({ success: true, record });
});

// POST /api/patients/:id/account
// A health worker or admin creates a login for a patient who does not have one yet.
export const createPatientAccount = asyncHandler(async (req, res) => {
  if (req.patient.user) throw new AppError('This patient already has a login.', 409);

  const user = await User.create({
    name: req.patient.name,
    email: req.body.email,
    password: req.body.password,
    phone: req.patient.phone,
    role: ROLES.PATIENT,
  });
  req.patient.user = user._id;
  await req.patient.save();

  await logAudit(req, 'CREATE_PATIENT_ACCOUNT', 'Patient', req.patient._id);
  res.status(201).json({ success: true, message: 'Login created. Share the email and password with the patient.' });
});
