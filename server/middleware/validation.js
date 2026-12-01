const ApiError = require('../utils/ApiError');

// Validates req.body against a zod schema.
// On success req.body is replaced with the cleaned data. Unknown fields are removed,
// which also protects against users sending fields like "role" or "isActive" we did not expect.
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw new ApiError(400, 'Please check the highlighted fields', details);
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
