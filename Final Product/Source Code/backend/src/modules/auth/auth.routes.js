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


export default router;
