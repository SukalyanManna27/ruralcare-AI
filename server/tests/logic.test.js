// Run with: npm test   (no database needed - these test the plain rules)
process.env.JWT_SECRET = 'test-secret-test-secret';
process.env.APP_TIMEZONE = 'Asia/Kolkata';
const test = require('node:test');
const assert = require('node:assert/strict');

const { addDays, calculateAge, todayString } = require('../utils/helpers');
const { generateSlots } = require('../services/appointmentService');
const { effectiveStatus, bucketFilter } = require('../services/followUpService');
const { canTransition, canManageReferral } = require('../services/referralService');
const { sortQueue } = require('../services/consultationService');
const { vitalsSchema } = require('../validators/consultationValidators');
const { validateAssessment } = require('../services/ai/assessmentService');
const { validateSummary } = require('../services/ai/summaryService');
const { validateExtraction } = require('../services/ai/translationService');
const { parseJsonObject, hasUnsafeLanguage } = require('../services/ai/aiUtils');

test('dates', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(calculateAge('1972-03-14', new Date('2026-03-13T00:00:00Z')), 53);
  assert.equal(calculateAge('1972-03-14', new Date('2026-03-14T00:00:00Z')), 54);
  assert.match(todayString(), /^\d{4}-\d{2}-\d{2}$/);
});

test('slots come from the doctor weekly hours and skip booked / past times', () => {
  const availability = [{ dayOfWeek: 1, startTime: '09:00', endTime: '10:00', slotMinutes: 20 }]; // Monday
  const monday = '2026-11-23';
  const all = generateSlots({ availability, date: monday, today: '2026-11-22', nowTime: '08:00' });
  assert.deepEqual(all, ['09:00', '09:20', '09:40']);
  const booked = generateSlots({ availability, date: monday, bookedTimes: ['09:20'], today: '2026-11-22', nowTime: '08:00' });
  assert.deepEqual(booked, ['09:00', '09:40']);
  const laterToday = generateSlots({ availability, date: monday, today: monday, nowTime: '09:10' });
  assert.deepEqual(laterToday, ['09:20', '09:40']);
  assert.deepEqual(generateSlots({ availability, date: '2026-11-24', today: '2026-11-22', nowTime: '08:00' }), []); // Tuesday
  assert.deepEqual(generateSlots({ availability, date: '2026-11-16', today: '2026-11-22', nowTime: '08:00' }), []); // past
});

test('follow-up OVERDUE is calculated, not stored', () => {
  assert.equal(effectiveStatus({ status: 'PENDING', dueDate: '2026-11-20' }, '2026-11-22'), 'OVERDUE');
  assert.equal(effectiveStatus({ status: 'PENDING', dueDate: '2026-11-22' }, '2026-11-22'), 'PENDING');
  assert.equal(effectiveStatus({ status: 'COMPLETED', dueDate: '2026-11-01' }, '2026-11-22'), 'COMPLETED');
  assert.deepEqual(bucketFilter('overdue', '2026-11-22'), { status: 'PENDING', dueDate: { $lt: '2026-11-22' } });
});

test('referral status order and permissions', () => {
  assert.ok(canTransition('CREATED', 'ACCEPTED'));
  assert.ok(!canTransition('CREATED', 'COMPLETED'));
  assert.ok(!canTransition('COMPLETED', 'CANCELLED'));
  const referral = { receivingFacility: 'B', referringFacility: 'A', createdBy: 'u1' };
  assert.ok(canManageReferral({ role: 'DOCTOR', facility: 'B', _id: 'u2' }, referral, 'ACCEPTED'));
  assert.ok(!canManageReferral({ role: 'DOCTOR', facility: 'A', _id: 'u2' }, referral, 'ACCEPTED'));
  assert.ok(canManageReferral({ role: 'DOCTOR', facility: 'A', _id: 'u2' }, referral, 'CANCELLED'));
  assert.ok(canManageReferral({ role: 'ADMIN', _id: 'x' }, referral, 'ACCEPTED'));
});

test('queue: higher priority first, then longest waiting', () => {
  const sorted = sortQueue([
    { id: 'normal-old', queuePriority: 'NORMAL', sentToDoctorAt: '2026-11-22T08:00:00Z' },
    { id: 'urgent', queuePriority: 'URGENT', sentToDoctorAt: '2026-11-22T09:00:00Z' },
    { id: 'high-old', queuePriority: 'HIGH', sentToDoctorAt: '2026-11-22T07:00:00Z' },
    { id: 'high-new', queuePriority: 'HIGH', sentToDoctorAt: '2026-11-22T08:30:00Z' },
  ]);
  assert.deepEqual(sorted.map((c) => c.id), ['urgent', 'high-old', 'high-new', 'normal-old']);
});

test('vitals reject obviously wrong values', () => {
  assert.ok(vitalsSchema.safeParse({ temperature: 102, spo2: 91, heartRate: 110, systolic: 140, diastolic: 90 }).success);
  assert.ok(!vitalsSchema.safeParse({ temperature: 980 }).success);
  assert.ok(!vitalsSchema.safeParse({ spo2: 120 }).success);
  assert.ok(!vitalsSchema.safeParse({ systolic: 80, diastolic: 120 }).success);
  assert.ok(!vitalsSchema.safeParse({ systolic: 120 }).success); // needs both
});

test('AI assessment output is validated', () => {
  const good = { priority: 'high', summary: 'These reported symptoms may require prompt clinical assessment.', concerningFactors: ['Low SpO2 reading'], missingInformation: ['Chest examination'], suggestedNextStep: 'Prompt clinical assessment' };
  assert.equal(validateAssessment(good).priority, 'HIGH');
  assert.throws(() => validateAssessment({ ...good, priority: 'CRITICAL' }));
  assert.throws(() => validateAssessment({ ...good, summary: 'You have pneumonia.' }));
  assert.throws(() => validateAssessment({ ...good, suggestedNextStep: 'Give amoxicillin 500 mg' }));
  assert.throws(() => validateAssessment(null));
});

test('AI summary and extraction are validated', () => {
  assert.ok(validateSummary('PATIENT SUMMARY\n\n54-year-old male.'));
  assert.throws(() => validateSummary('Here is a summary'));
  assert.throws(() => validateSummary('PATIENT SUMMARY\nThe patient was diagnosed with malaria'));
  const out = validateExtraction({ symptoms: ['fever', 'cough'], duration: '4 days', notes: null });
  assert.deepEqual(out, { symptoms: ['fever', 'cough'], duration: '4 days', notes: null });
  assert.throws(() => validateExtraction({ symptoms: 'fever' }));
});

test('JSON is found even when the model adds fences or text', () => {
  assert.deepEqual(parseJsonObject('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonObject('Sure! {"a":1} Hope that helps'), { a: 1 });
  assert.throws(() => parseJsonObject('no json here'));
  assert.ok(hasUnsafeLanguage('Take paracetamol 500 mg twice a day'));
  assert.ok(!hasUnsafeLanguage('These symptoms may require prompt clinical assessment'));
});
