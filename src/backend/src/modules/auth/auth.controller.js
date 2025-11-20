import * as service from './auth.service.js';

export const register = (req, res) => service.register(req, res);
export const login = (req, res) => service.login(req, res);
export const mfaVerify = (req, res) => service.mfaVerify(req, res);

export const logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
};

export const me = (req, res) => {
  if (!req.session.user) return res.status(401).json({ authenticated: false });
  res.json({ authenticated: true, user: req.session.user });
};
