import { Router } from 'express';
import * as controller from './groups.controller.js';

const router = Router();
// Routes for group management
router.post('/groups', controller.createGroup);
router.post('/groups/join', controller.joinGroup);
router.get('/groups', controller.listGroups);
router.get('/groups/:groupId', controller.getGroupDetails);
router.get('/groups/:groupId/members', controller.listGroupMembers);
router.post('/groups/:groupId/leave', controller.leaveGroup);
router.post('/groups/:groupId/invite', controller.inviteToGroup);
router.get('/groups/discover', controller.discoverGroups);
router.get('/groups/ping', controller.pingGroupService);


export default router;
