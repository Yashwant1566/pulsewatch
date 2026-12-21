const { clearAuthCookie, setAuthCookie } = require('../utils/authCookie');
const { login, register, serializeUser } = require('../auth/service');

async function registerUser(req, res) {
  const result = await register(req.body);
  setAuthCookie(res, result.token);
  return res.status(201).json({ user: result.user });
}

async function loginUser(req, res) {
  const result = await login(req.body);
  setAuthCookie(res, result.token);
  return res.status(200).json({ user: result.user });
}

function logoutUser(req, res) {
  clearAuthCookie(res);
  return res.status(204).end();
}

function getCurrentUser(req, res) {
  return res.status(200).json({ user: serializeUser(req.user) });
}

module.exports = { getCurrentUser, loginUser, logoutUser, registerUser };
