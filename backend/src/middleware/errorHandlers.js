const HttpError = require('../errors/HttpError');

function notFoundHandler(req, res, next) {
  next(new HttpError(404, 'NOT_FOUND', 'Route not found'));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let status = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';
  let details;

  if (error instanceof HttpError) {
    status = error.status;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error?.type === 'entity.parse.failed' && error.status === 400) {
    status = 400;
    code = 'INVALID_JSON';
    message = 'Request body must contain valid JSON';
  } else if (error?.name === 'ValidationError') {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request data is invalid';
    details = Object.values(error.errors || {}).map(({ path }) => ({ path }));
  } else if (error?.code === 11000) {
    status = 409;
    code = 'CONFLICT';
    message = 'A record with that value already exists';
  }

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(error);
  }

  const body = { error: { code, message } };
  if (details) body.error.details = details;
  return res.status(status).json(body);
}

module.exports = { errorHandler, notFoundHandler };
