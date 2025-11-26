import * as service from './auth.service.js';
import { tempRegistrations } from "./auth.service.js";
import { startRegistrationService, verifyRegistrationService, resendRegisterCodeService} from "./auth.service.js";

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  const result = await startRegistrationService(name, email, password);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  return res.json(result); // { status: "VERIFY_EMAIL", registerToken }
};

export const registerVerify = async (req, res) => {
  const { registerToken, code } = req.body;
  const result = await verifyRegistrationService(registerToken, code);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  return res.json(result); // { success: true }
};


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

export async function resendRegisterCode(req, res) {
  const { registerToken } = req.body;

  const result = await resendRegisterCodeService(registerToken);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  return res.json({ success: true });
}

//RESEND LOGIN MFA CODE
export async function resendLoginMfa(req, res) {
  const { mfaToken } = req.body;

  const result = await service.resendLoginMfaService(mfaToken);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  return res.json({ success: true });
}
