const HttpError = require('../errors/HttpError');

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new HttpError(400, 'VALIDATION_ERROR', 'Request query is invalid', result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))));
    }
    req.validatedQuery = result.data;
    return next();
  };
}

module.exports = validateQuery;
