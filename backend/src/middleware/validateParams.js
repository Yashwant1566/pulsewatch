const HttpError = require('../errors/HttpError');

function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return next(new HttpError(400, 'VALIDATION_ERROR', 'The resource id is invalid'));
  }
  return next();
}

module.exports = { validateObjectId };
