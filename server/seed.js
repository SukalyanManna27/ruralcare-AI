// Loads demo data into MongoDB:  npm run seed
// WARNING: this DELETES everything in the RuralCare collections first.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { addDays, todayString } = require('./utils/helpers');
const data = require('./mock/sampleData');

const Appointment = require('./models/Appointment');
const AuditLog = require('./models/AuditLog');
const Consultation = require('./models/Consultation');
const Facility = require('./models/Facility');
const FollowUp = require('./models/FollowUp');
const MedicalRecord = require('./models/MedicalRecord');
const Notification = require('./models/Notification');
const Patient = require('./models/Patient');
const Referral = require('./models/Referral');
const User = require('./models/User');

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production.');
  await connectDB();

  const models = [Appointment, AuditLog, Consultation, Facility, FollowUp, MedicalRecord, Notification, Patient, Referral, User];
  await Promise.all(models.map((Model) => Model.deleteMany({})));

  const password = process.env.SEED_PASSWORD || 'Password@123';
  const today = todayString();

  const facility = {};
  for (const item of data.facilities) facility[item.key] = await Facility.create(item);

  const patient = {};
  for (const item of data.patients) patient[item.key] = await Patient.create({ ...item, registeredFacility: facility.phc._id });

  const user = {};
  for (const item of data.users) {
    // create() (not insertMany) so the password gets hashed by the model
    user[item.key] = await User.create({
      name: item.name, email: item.email, password, role: item.role,
      facility: item.facility ? facility[item.facility]._id : undefined,
      specialization: item.specialization, availability: item.availability,
      patientProfile: item.patient ? patient[item.patient]._id : undefined,
    });
  }

  for (const record of data.medicalRecords) {
    await MedicalRecord.create({ ...record, patient: patient[record.patient]._id, recordedBy: user.hwPhc._id });
  }

  // 1. An old, completed consultation for Ramesh (history)
  await Consultation.create({
    patient: patient.ramesh._id, healthWorker: user.hwPhc._id, doctor: user.doctorPhc._id, facility: facility.phc._id,
    visitDate: addDays(today, -60), symptoms: ['Headache'], duration: '2 days',
    vitals: { systolic: 150, diastolic: 95, heartRate: 78 }, status: 'COMPLETED', queuePriority: 'NORMAL',
    sentToDoctorAt: new Date(), clinicalNotes: 'Routine blood pressure review.',
    doctorDecision: { decision: 'LOCAL_TREATMENT', notes: 'Continue current plan', decidedBy: user.doctorPhc._id, decidedAt: new Date() },
  });

  // 2. A waiting case: today, high priority, ready for the doctor (no AI output stored; run it in the app)
  await Consultation.create({
    patient: patient.ramesh._id, healthWorker: user.hwPhc._id, doctor: user.doctorPhc._id, facility: facility.phc._id,
    visitDate: today, symptoms: ['Fever', 'Cough', 'Breathing difficulty'], duration: '4 days',
    vitals: { temperature: 102, spo2: 91, heartRate: 110, systolic: 140, diastolic: 90 },
    status: 'WAITING', queuePriority: 'HIGH', sentToDoctorAt: new Date(),
  });

  // 3. A second waiting case, normal priority
  await Consultation.create({
    patient: patient.lakshmi._id, healthWorker: user.hwPhc._id, doctor: user.doctorPhc._id, facility: facility.phc._id,
    visitDate: today, symptoms: ['Headache'], duration: '1 day', vitals: { temperature: 99, heartRate: 82 },
    status: 'WAITING', queuePriority: 'NORMAL', sentToDoctorAt: new Date(Date.now() - 20 * 60 * 1000),
  });

  // 4. A draft the health worker has not sent yet
  await Consultation.create({
    patient: patient.arjun._id, healthWorker: user.hwPhc._id, facility: facility.phc._id,
    visitDate: today, symptoms: ['Cough'], duration: '3 days', vitals: { temperature: 100.2 }, status: 'DRAFT',
  });

  // A completed referral story for Fatima: PHC -> District Hospital, created, waiting to be accepted
  const referral = await Referral.create({
    patient: patient.fatima._id, referringFacility: facility.phc._id, receivingFacility: facility.district._id,
    department: 'Cardiology', reason: 'Needs specialist review', priority: 'MODERATE', createdBy: user.doctorPhc._id,
    statusHistory: [{ status: 'CREATED', changedBy: user.doctorPhc._id, changedAt: new Date() }],
  });

  // Follow-ups: one due today, one overdue, one upcoming
  const followUps = [
    { patient: 'ramesh', dueDate: today, reason: 'Check blood pressure' },
    { patient: 'fatima', dueDate: addDays(today, -3), reason: 'Review blood sugar log' },
    { patient: 'lakshmi', dueDate: addDays(today, 7), reason: 'Headache review' },
  ];
  for (const item of followUps) {
    await FollowUp.create({
      patient: patient[item.patient]._id, createdBy: user.doctorPhc._id, assignedHealthWorker: user.hwPhc._id,
      dueDate: item.dueDate, reason: item.reason, instructions: 'Record vitals and report back to the doctor.',
    });
  }

  await Notification.create({ user: user.patientUser._id, title: 'Welcome', message: 'Your RuralCare account is ready.' });

  console.log('Demo data loaded. Login password for every account:', password);
  data.users.forEach((u) => console.log(`  ${u.role.padEnd(13)} ${u.email}`));
  console.log('Referral created:', String(referral._id));
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
