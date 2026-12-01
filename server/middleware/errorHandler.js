const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// One place that turns every error into the same JSON shape: { message, details? }.
// Express 5 sends errors from async functions here automatically.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message;
  let details = err.details;

  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id format';
  } else if (err.code === 11000) {
    status = 409;
    message = 'A record with this value already exists';
  }

  // Never leak internals for unexpected errors. Log only the message, not request bodies (patient data).
  if (status >= 500) {
    console.error('Server error:', err.message);
    if (!err.statusCode) message = 'Something went wrong on the server';
  }

  res.status(status).json({ message, ...(details ? { details } : {}) });
}

module.exports = { notFound, errorHandler };
