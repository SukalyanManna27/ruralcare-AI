const Patient = require('../models/Patient');
const MedicalRecord = require('../models/MedicalRecord');
const Consultation = require('../models/Consultation');
const Referral = require('../models/Referral');
const FollowUp = require('../models/FollowUp');
const ApiError = require('../utils/ApiError');
const { escapeRegex, todayString } = require('../utils/helpers');
const { assertCanAccessPatient } = require('../services/patientService');
const { withEffectiveStatus } = require('../services/followUpService');
const { audit } = require('../services/auditService');

// POST /api/patients  (health worker)
async function createPatient(req, res) {
  const patient = await Patient.create({
    ...req.body,
    registeredFacility: req.user.facility,
    createdBy: req.user._id,
  });
  await audit(req, 'CREATE_PATIENT', 'Patient', patient._id);
  res.status(201).json({ patient });
}

// GET /api/patients?search=  (health worker: everyone, doctor: only their own patients)
async function listPatients(req, res) {
  const filter = {};
  if (req.user.role === 'DOCTOR') {
    filter._id = { $in: await Consultation.distinct('patient', { doctor: req.user._id }) };
  }
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: pattern }, { phone: pattern }, { patientCode: pattern }];
  }
  const patients = await Patient.find(filter).sort({ name: 1 }).limit(50);
  res.json({ patients });
}

// GET /api/patients/:id  -> the patient plus everything linked to them
async function getPatient(req, res) {
  await assertCanAccessPatient(req.user, req.params.id);
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Patient not found');

  const isPatient = req.user.role === 'PATIENT';
  // Patients see their own history but not the AI decision-support fields meant for staff.
  const consultationFields = isPatient ? '-aiAssessment -aiSummary' : '';

  const [medicalRecords, consultations, referrals, followUps] = await Promise.all([
    MedicalRecord.find({ patient: patient._id }).sort({ createdAt: -1 }),
    Consultation.find({ patient: patient._id }).select(consultationFields).sort({ createdAt: -1 }).limit(20)
      .populate('doctor', 'name').populate('healthWorker', 'name'),
    Referral.find({ patient: patient._id }).sort({ createdAt: -1 }).limit(20)
      .populate('receivingFacility', 'name').populate('referringFacility', 'name'),
    FollowUp.find({ patient: patient._id }).sort({ dueDate: -1 }).limit(20),
  ]);

  await audit(req, 'VIEW_PATIENT', 'Patient', patient._id);
  const today = todayString();
  res.json({
    patient,
    medicalRecords,
    consultations,
    referrals,
    followUps: followUps.map((followUp) => withEffectiveStatus(followUp, today)),
  });
}

// PUT /api/patients/:id  (health worker)
async function updatePatient(req, res) {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Patient not found');
  patient.set(req.body);
  await patient.save();
  await audit(req, 'UPDATE_PATIENT', 'Patient', patient._id);
  res.json({ patient });
}

// POST /api/patients/:id/medical-records  (health worker or the patient's doctor)
async function addMedicalRecord(req, res) {
  await assertCanAccessPatient(req.user, req.params.id);
  const record = await MedicalRecord.create({
    ...req.body,
    patient: req.params.id,
    recordedBy: req.user._id,
    recordedDate: req.body.recordedDate || todayString(),
  });
  await audit(req, 'ADD_MEDICAL_RECORD', 'Patient', req.params.id);
  res.status(201).json({ record });
}

// GET /api/patients/:id/consultations
async function listPatientConsultations(req, res) {
  await assertCanAccessPatient(req.user, req.params.id);
  const fields = req.user.role === 'PATIENT' ? '-aiAssessment -aiSummary' : '';
  const consultations = await Consultation.find({ patient: req.params.id }).select(fields).sort({ createdAt: -1 });
  res.json({ consultations });
}

module.exports = { createPatient, listPatients, getPatient, updatePatient, addMedicalRecord, listPatientConsultations };
