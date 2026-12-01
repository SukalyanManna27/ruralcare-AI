export const ROLES = {
  PATIENT: 'PATIENT',
  HEALTH_WORKER: 'HEALTH_WORKER',
  DOCTOR: 'DOCTOR',
  ADMIN: 'ADMIN',
};

// Where each role lands after login, and the URL prefix of its dashboard.
export const ROLE_HOME = {
  PATIENT: '/patient',
  HEALTH_WORKER: '/healthworker',
  DOCTOR: '/doctor',
  ADMIN: '/admin',
};

export const ROLE_LABELS = {
  PATIENT: 'Patient',
  HEALTH_WORKER: 'Health worker',
  DOCTOR: 'Doctor',
  ADMIN: 'Administrator',
};

export const PRIORITIES = ['NORMAL', 'MODERATE', 'HIGH', 'URGENT'];

export const COMMON_SYMPTOMS = [
  'Fever',
  'Cough',
  'Chest pain',
  'Breathing difficulty',
  'Headache',
  'Abdominal pain',
  'Vomiting',
  'Diarrhoea',
  'Body ache',
  'Dizziness',
  'Weakness',
  'Rash',
];

// Same "obviously invalid" limits the server uses. They catch typing mistakes only.
export const VITAL_FIELDS = [
  { name: 'temperature', label: 'Temperature', unit: '°F', min: 90, max: 110, step: '0.1' },
  { name: 'heartRate', label: 'Heart rate', unit: 'bpm', min: 20, max: 250, step: '1' },
  { name: 'spo2', label: 'SpO2', unit: '%', min: 50, max: 100, step: '1' },
  { name: 'respiratoryRate', label: 'Respiratory rate', unit: '/min', min: 4, max: 80, step: '1' },
  { name: 'weight', label: 'Weight', unit: 'kg', min: 1, max: 300, step: '0.1' },
];
export const BP_LIMITS = { systolic: { min: 50, max: 260 }, diastolic: { min: 30, max: 160 } };

export const FACILITY_TYPE_LABELS = {
  SUB_CENTRE: 'Sub-centre',
  PHC: 'Primary Health Centre',
  RURAL_HOSPITAL: 'Rural hospital',
  DISTRICT_HOSPITAL: 'District hospital',
};

export const REFERRAL_STATUSES = ['CREATED', 'ACCEPTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'];
export const APPOINTMENT_STATUSES = ['BOOKED', 'COMPLETED', 'CANCELLED', 'MISSED'];
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const AI_DISCLAIMER =
  'AI-generated decision support. Final clinical assessment must be made by a qualified healthcare professional.';

// Languages for voice / text entry. "speech" is the code the browser speech recogniser needs.
export const INPUT_LANGUAGES = [
  { code: 'en', label: 'English', speech: 'en-IN' },
  { code: 'hi', label: 'हिन्दी (Hindi)', speech: 'hi-IN' },
  { code: 'bn', label: 'বাংলা (Bengali)', speech: 'bn-IN' },
];

// Badge colours. Meaning is also written as text, never colour alone.
export const STATUS_TONES = {
  NORMAL: 'slate',
  MODERATE: 'amber',
  HIGH: 'orange',
  URGENT: 'red',
  CREATED: 'blue',
  ACCEPTED: 'indigo',
  SCHEDULED: 'violet',
  COMPLETED: 'green',
  CANCELLED: 'slate',
  BOOKED: 'blue',
  MISSED: 'red',
  PENDING: 'amber',
  OVERDUE: 'red',
  DRAFT: 'slate',
  WAITING: 'amber',
  LOCAL_TREATMENT: 'green',
  REFERRED: 'violet',
};
