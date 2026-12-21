const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../config/env');
const HttpError = require('../errors/HttpError');
const { getUserForToken } = require('../auth/service');

const COOKIE_NAME = 'pulsewatch_token';
const JWT_ISSUER = 'pulsewatch';
const JWT_AUDIENCE = 'pulsewatch-web';

async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return next(new HttpError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required'));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch {
    return next(new HttpError(401, 'INVALID_SESSION', 'Your session is invalid or has expired'));
  }

  if (typeof payload.sub !== 'string' || !mongoose.isValidObjectId(payload.sub)) {
    return next(new HttpError(401, 'INVALID_SESSION', 'Your session is invalid or has expired'));
  }

  const user = await getUserForToken(payload.sub);
  if (!user || !user.isActive) {
    return next(new HttpError(401, 'INVALID_SESSION', 'Your session is invalid or has expired'));
  }

  req.user = user;
  return next();
}

module.exports = { COOKIE_NAME, requireAuth };
