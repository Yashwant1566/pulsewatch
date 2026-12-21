const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const HttpError = require('../errors/HttpError');
const User = require('../models/User');

const BCRYPT_COST = 12;
const JWT_ISSUER = 'pulsewatch';
const JWT_AUDIENCE = 'pulsewatch-web';

function signToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    statusPageSlug: user.statusPageSlug,
    createdAt: user.createdAt,
  };
}

async function register({ email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  let user;

  try {
    user = await User.create({ email, passwordHash });
  } catch (error) {
    if (error?.code === 11000) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'An account with that email already exists');
    }
    throw error;
  }

  return { token: signToken(user._id.toString()), user: serializeUser(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  if (!user.isActive) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  return { token: signToken(user._id.toString()), user: serializeUser(user) };
}

async function getUserForToken(userId) {
  return User.findById(userId);
}

module.exports = { getUserForToken, login, register, serializeUser };
