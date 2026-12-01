// An error we throw on purpose, with an HTTP status code the client can understand.
// The central error handler turns it into a JSON response.
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = ApiError;
