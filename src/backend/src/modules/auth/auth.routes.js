import { Router } from 'express';
import * as controller from './auth.controller.js';

const router = Router();

// AUTH ROUTES

// Routes for registration, login, MFA, logout, and user info
router.post('/register', controller.register);
router.post("/register/verify", controller.registerVerify);
router.post('/login', controller.login);
router.post('/mfa/verify', controller.mfaVerify);
router.post("/mfa/resend", controller.resendLoginMfa);
router.post('/logout', controller.logout);
router.get('/me', controller.me);
router.post("/register/resend", controller.resendRegisterCode);

// Routes for group management
router.post('/groups', controller.createGroup);
router.post('/groups/join', controller.joinGroup);
router.get('/groups', controller.listGroups);
router.get('/groups/:groupId', controller.getGroupDetails);
router.get('/groups/:groupId/members', controller.listGroupMembers);
router.post('/groups/:groupId/leave', controller.leaveGroup);
router.post('/groups/:groupId/invite', controller.inviteToGroup);
router.get('/groups/discover?query=:query', controller.discoverGroups);
router.get('/groups/ping', controller.pingGroupService);


export default router;
