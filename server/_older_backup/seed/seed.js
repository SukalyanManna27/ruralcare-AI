// Creates sample data so you can try the app right away.
//   npm run seed              -> only runs if the database has no users yet
//   npm run seed -- --reset   -> DELETES all data first, then loads the sample data
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Facility from '../models/Facility.js';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Consultation from '../models/Consultation.js';
import Slot from '../models/Slot.js';
import FollowUp from '../models/FollowUp.js';
import Referral from '../models/Referral.js';
import Appointment from '../models/Appointment.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { toDateKey } from '../utils/helpers.js';

const PASSWORD = process.env.SEED_PASSWORD || 'Password123!';
const reset = process.argv.includes('--reset');

const daysFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(0, 0, 0, 0);
  return date;
};

const run = async () => {
  await connectDB();

  if (reset) {
    const models = [User, Facility, Patient, MedicalRecord, Consultation, Slot, FollowUp, Referral, Appointment, Notification, AuditLog];
    await Promise.all(models.map((Model) => Model.deleteMany({})));
    console.log('Existing data deleted.');
  } else if ((await User.countDocuments()) > 0) {
    console.log('Database already has users. Run "npm run seed -- --reset" to replace everything.');
    return;
  }

  // ---- Facilities (sample names) ----
  const [subCentre, phc, districtHospital] = await Facility.create([
    {
      name: 'Rampur Sub-Centre',
      type: 'SUB_CENTRE',
      location: { village: 'Rampur', district: 'Murshidabad', state: 'West Bengal', pincode: '742101' },
      departments: ['General Medicine'],
      services: ['Immunisation', 'Antenatal check-up', 'Basic first aid'],
      contact: { phone: '9000000001' },
    },
    {
      name: 'Kandi Primary Health Centre',
      type: 'PHC',
      location: { village: 'Kandi', district: 'Murshidabad', state: 'West Bengal', pincode: '742137' },
      departments: ['General Medicine', 'Paediatrics', 'Maternity'],
      services: ['Outpatient care', 'Laboratory tests', 'Maternity care'],
      contact: { phone: '9000000002' },
    },
    {
      name: 'Berhampore District Hospital',
      type: 'DISTRICT_HOSPITAL',
      location: { village: 'Berhampore', district: 'Murshidabad', state: 'West Bengal', pincode: '742101' },
      departments: ['General Medicine', 'Cardiology', 'Pulmonology', 'Orthopaedics', 'Paediatrics', 'Emergency'],
      services: ['Inpatient care', 'X-ray', 'ICU', 'Surgery'],
      contact: { phone: '9000000003' },
    },
  ]);

  // ---- Staff and one patient login ----
  const [, doctorPhc, doctorDistrict, workerSub, workerPhc, patientUser] = await User.create([
    { name: 'Admin User', email: 'admin@ruralcare.test', password: PASSWORD, role: 'admin' },
    { name: 'Dr. Ananya Sen', email: 'doctor.phc@ruralcare.test', password: PASSWORD, role: 'doctor', facility: phc._id, phone: '9100000001' },
    { name: 'Dr. Rajesh Banerjee', email: 'doctor.district@ruralcare.test', password: PASSWORD, role: 'doctor', facility: districtHospital._id, phone: '9100000002' },
    { name: 'Sunita Mondal', email: 'worker.rampur@ruralcare.test', password: PASSWORD, role: 'healthworker', facility: subCentre._id, phone: '9200000001' },
    { name: 'Rina Das', email: 'worker.kandi@ruralcare.test', password: PASSWORD, role: 'healthworker', facility: phc._id, phone: '9200000002' },
    { name: 'Mohan Das', email: 'patient@ruralcare.test', password: PASSWORD, role: 'patient', phone: '9300000001' },
  ]);

  // ---- Patients ----
  const [mohan, , arjun, kabita] = await Patient.create([
    {
      user: patientUser._id,
      name: 'Mohan Das',
      dateOfBirth: new Date(new Date().getFullYear() - 54, 2, 14),
      gender: 'MALE',
      phone: '9300000001',
      address: { village: 'Rampur', district: 'Murshidabad', state: 'West Bengal' },
      bloodGroup: 'B+',
      allergies: ['penicillin'],
      currentMedications: ['amlodipine 5 mg daily'],
      registeredFacility: subCentre._id,
      createdBy: workerSub._id,
    },
    {
      name: 'Salma Khatun',
      dateOfBirth: new Date(new Date().getFullYear() - 29, 7, 2),
      gender: 'FEMALE',
      phone: '9300000002',
      address: { village: 'Rampur', district: 'Murshidabad', state: 'West Bengal' },
      bloodGroup: 'O+',
      registeredFacility: subCentre._id,
      createdBy: workerSub._id,
    },
    {
      name: 'Arjun Roy',
      dateOfBirth: new Date(new Date().getFullYear() - 8, 10, 21),
      gender: 'MALE',
      phone: '9300000003',
      address: { village: 'Kandi', district: 'Murshidabad', state: 'West Bengal' },
      registeredFacility: phc._id,
      createdBy: workerPhc._id,
    },
    {
      name: 'Kabita Ghosh',
      dateOfBirth: new Date(new Date().getFullYear() - 67, 0, 9),
      gender: 'FEMALE',
      phone: '9300000004',
      address: { village: 'Kandi', district: 'Murshidabad', state: 'West Bengal' },
      bloodGroup: 'A+',
      allergies: [],
      currentMedications: ['metformin 500 mg twice daily'],
      registeredFacility: phc._id,
      createdBy: workerPhc._id,
    },
  ]);

  // ---- Medical history ----
  await MedicalRecord.create([
    { patient: mohan._id, recordType: 'CONDITION', title: 'Hypertension', description: 'On treatment since 2021.', addedBy: workerSub._id },
    { patient: mohan._id, recordType: 'REPORT', title: 'Blood sugar report (fasting)', description: 'Fasting glucose within the normal range.', addedBy: workerSub._id },
    { patient: kabita._id, recordType: 'CONDITION', title: 'Type 2 diabetes', addedBy: workerPhc._id },
    { patient: kabita._id, recordType: 'CONDITION', title: 'Hypertension', addedBy: workerPhc._id },
    { patient: arjun._id, recordType: 'VACCINATION', title: 'MR vaccine - dose 2', addedBy: workerPhc._id },
  ]);

  // ---- One past, completed consultation for Mohan (21 days ago) ----
  const threeWeeksAgo = new Date();
  threeWeeksAgo.setDate(threeWeeksAgo.getDate() - 21);
  const pastVisit = await Consultation.create({
    patient: mohan._id,
    healthWorker: workerSub._id,
    doctor: doctorPhc._id,
    facility: subCentre._id,
    status: 'COMPLETED',
    symptoms: ['headache', 'dizziness'],
    symptomDuration: '2 days',
    vitals: { systolic: 150, diastolic: 95, heartRate: 82, spo2: 98, temperature: 98.4 },
    relevantHistory: ['hypertension'],
    clinicalNotes: 'Blood pressure above target. Reviewed adherence and advised follow-up.',
    doctorDecision: {
      decision: 'TREAT_LOCALLY',
      notes: 'Continue current medication. Recheck blood pressure at next visit.',
      decidedBy: doctorPhc._id,
      decidedAt: threeWeeksAgo,
    },
    createdAt: threeWeeksAgo,
  });

  // ---- A pending follow-up for Mohan, assigned to the Rampur health worker ----
  await FollowUp.create({
    patient: mohan._id,
    consultation: pastVisit._id,
    doctor: doctorPhc._id,
    assignedHealthWorker: workerSub._id,
    followUpDate: daysFromNow(3),
    reason: 'Blood pressure recheck',
    instructions: 'Measure blood pressure and confirm the patient is taking medication regularly.',
  });

  // ---- Appointment slots at the district hospital for the next 5 days ----
  const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30'];
  const slots = [];
  for (let day = 1; day <= 5; day++) {
    const date = toDateKey(daysFromNow(day));
    times.forEach((startTime) =>
      slots.push({ doctor: doctorDistrict._id, facility: districtHospital._id, date, startTime })
    );
  }
  await Slot.create(slots);

  console.log('\nSample data loaded. Every account uses the password: ' + PASSWORD);
  console.log('  Admin:         admin@ruralcare.test');
  console.log('  Doctor (PHC):  doctor.phc@ruralcare.test');
  console.log('  Doctor (Dist): doctor.district@ruralcare.test');
  console.log('  Health worker: worker.rampur@ruralcare.test  /  worker.kandi@ruralcare.test');
  console.log('  Patient:       patient@ruralcare.test');
};

run()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
