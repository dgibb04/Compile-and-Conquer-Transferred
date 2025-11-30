import { Router } from 'express';
import * as controller from './groups.controller.js';

const router = Router();
// Routes for group management
router.post('/', controller.createGroup);
router.post('/join', controller.joinGroup);
router.post('/:groupId/join', controller.joinGroup);
router.get('/', controller.listGroups);
router.get('/discover', controller.discoverGroups);
router.get('/ping', controller.pingGroupService);
router.get('/:groupId', controller.getGroupDetails);
router.get('/:groupId/members', controller.listGroupMembers);
router.post('/:groupId/leave', controller.leaveGroup);
router.post('/:groupId/invite', controller.inviteToGroup);


export default router;
