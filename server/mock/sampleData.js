// Realistic but FICTIONAL demo data. Used only by `npm run seed`, which writes it into MongoDB.
// Every name, phone number and place below is made up.
const { todayString, addDays } = require('../utils/helpers');

const today = todayString();

const facilities = [
  {
    key: 'subcentre', name: 'Rampur Sub-Centre', type: 'SUB_CENTRE',
    location: { village: 'Rampur', district: 'Demo District', state: 'Demo State' },
    departments: ['General Medicine'], services: ['Basic check-up', 'Immunisation'],
    contact: { phone: '9000000001' },
  },
  {
    key: 'phc', name: 'Sundarpur Primary Health Centre', type: 'PHC',
    location: { village: 'Sundarpur', district: 'Demo District', state: 'Demo State' },
    departments: ['General Medicine', 'Maternal Health'], services: ['Laboratory (basic)', 'Pharmacy'],
    contact: { phone: '9000000002' },
  },
  {
    key: 'rural', name: 'Nabagram Rural Hospital', type: 'RURAL_HOSPITAL',
    location: { village: 'Nabagram', district: 'Demo District', state: 'Demo State' },
    departments: ['General Medicine', 'Paediatrics', 'Obstetrics'], services: ['X-ray', 'Laboratory'],
    contact: { phone: '9000000003' },
  },
  {
    key: 'district', name: 'Demo District Hospital', type: 'DISTRICT_HOSPITAL',
    location: { district: 'Demo District', state: 'Demo State', address: 'Hospital Road' },
    departments: ['General Medicine', 'Cardiology', 'Pulmonology', 'Paediatrics', 'Surgery'],
    services: ['ICU', 'CT scan', 'Laboratory', 'Blood bank'],
    contact: { phone: '9000000004', email: 'info@district-hospital.example' },
  },
];

const weekdayHours = [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, startTime: '09:00', endTime: '13:00', slotMinutes: 20 }));

const users = [
  { key: 'admin', name: 'Anita Admin', email: 'admin@ruralcare.test', role: 'ADMIN' },
  { key: 'doctorPhc', name: 'Rahul Sen', email: 'doctor.phc@ruralcare.test', role: 'DOCTOR', facility: 'phc', specialization: 'General Medicine', availability: weekdayHours },
  { key: 'doctorDistrict', name: 'Meera Das', email: 'doctor.district@ruralcare.test', role: 'DOCTOR', facility: 'district', specialization: 'Pulmonology', availability: weekdayHours },
  { key: 'hwSub', name: 'Sunita Mondal', email: 'hw.rampur@ruralcare.test', role: 'HEALTH_WORKER', facility: 'phc' },
  { key: 'hwPhc', name: 'Kabir Ali', email: 'hw.sundarpur@ruralcare.test', role: 'HEALTH_WORKER', facility: 'phc' },
  { key: 'patientUser', name: 'Ramesh Kumar', email: 'patient@ruralcare.test', role: 'PATIENT', patient: 'ramesh' },
];

const patients = [
  {
    key: 'ramesh', name: 'Ramesh Kumar', dateOfBirth: '1972-03-14', gender: 'MALE', phone: '9100000001',
    address: { village: 'Rampur', district: 'Demo District', state: 'Demo State' },
    emergencyContact: { name: 'Geeta Kumar', phone: '9100000011', relation: 'Wife' },
    bloodGroup: 'B+', allergies: ['Penicillin'], currentMedications: ['Amlodipine'],
  },
  {
    key: 'lakshmi', name: 'Lakshmi Devi', dateOfBirth: '1988-09-02', gender: 'FEMALE', phone: '9100000002',
    address: { village: 'Sundarpur', district: 'Demo District', state: 'Demo State' },
    bloodGroup: 'O+', allergies: [], currentMedications: [],
  },
  {
    key: 'arjun', name: 'Arjun Mahato', dateOfBirth: '2018-06-21', gender: 'MALE', phone: '9100000003',
    address: { village: 'Nabagram', district: 'Demo District', state: 'Demo State' },
    allergies: [], currentMedications: [],
  },
  {
    key: 'fatima', name: 'Fatima Begum', dateOfBirth: '1955-12-30', gender: 'FEMALE', phone: '9100000004',
    address: { village: 'Rampur', district: 'Demo District', state: 'Demo State' },
    bloodGroup: 'A+', allergies: ['Sulfa drugs'], currentMedications: ['Metformin'],
  },
];

const medicalRecords = [
  { patient: 'ramesh', type: 'CONDITION', title: 'Hypertension', description: 'Diagnosed 2019, on regular medication', recordedDate: '2019-05-10' },
  { patient: 'fatima', type: 'CONDITION', title: 'Type 2 diabetes', description: 'Diagnosed 2015', recordedDate: '2015-08-01' },
  { patient: 'fatima', type: 'REPORT', title: 'Blood sugar report', description: 'Fasting glucose result noted by lab', recordedDate: addDays(today, -40) },
];

module.exports = { today, facilities, users, patients, medicalRecords };
