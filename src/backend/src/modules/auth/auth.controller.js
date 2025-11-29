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

// How to make the group table?
// fields: groupid, name, created_at, owner_id, members (separate table?), invitations (separate table?)

// GROUP MANAGEMENT CONTROLLERS
export async function createGroup(req, res) {
  return service.createGroup(req, res);
}

export async function joinGroup(req, res) {
  return service.joinGroup(req, res);
}

export async function listGroups(req, res) {
  return service.listGroups(req, res);
}

export async function getGroupDetails(req, res) {
  return service.getGroupDetails(req, res);
}

export async function listGroupMembers(req, res) {
  return service.listGroupMembers(req, res);
}

export async function leaveGroup(req, res) {
  return service.leaveGroup(req, res);
}

export async function inviteToGroup(req, res) {
  return service.inviteToGroup(req, res);
}

export async function discoverGroups(req, res) {
  return service.discoverGroups(req, res);
}

export async function pingGroupService(req, res) {
  return service.pingGroupService(req, res);
}