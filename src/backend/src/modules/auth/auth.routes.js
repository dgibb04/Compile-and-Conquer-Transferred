import { Router } from 'express';
import * as controller from './auth.controller.js';

const router = Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.post('/mfa/verify', controller.mfaVerify);
router.post('/logout', controller.logout);
router.get('/me', controller.me);

export default router;
