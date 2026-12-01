import Patient from '../models/Patient.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';

// For routes like /patients/:id/...
// Staff can open any patient. A patient can only open their own record.
// The loaded patient is placed on req.patient for the controller to use.
export const loadPatientWithAccess = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new AppError('Patient not found.', 404);

  const isPatientUser = req.user.role === ROLES.PATIENT;
  if (isPatientUser && String(patient.user) !== String(req.user._id)) {
    throw new AppError('You can only view your own records.', 403);
  }

  req.patient = patient;
  next();
});
