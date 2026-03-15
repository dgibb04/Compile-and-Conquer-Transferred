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
router.get('/permissions/defaults/role/:role', controller.getDefaultRolePermissions);
router.get('/:groupId/permissions/me', controller.getMyGroupPermissions);
router.get('/invitations/preview', controller.previewGroupInvitation);
router.get('/invitations/accept', controller.acceptGroupInvitation);
router.get('/:groupId', controller.getGroupDetails);
router.get('/:groupId/members', controller.listGroupMembers);
router.get('/:groupId/files', controller.listGroupFiles);
router.patch('/:groupId/members/:memberId', controller.updateMemberRole);
router.delete('/:groupId/members/:memberId', controller.removeMember);
router.delete('/:groupId', controller.deleteGroup);
router.get('/:groupId/permissions/role/:role', controller.getGroupRolePermissions);
router.get('/:groupId/permissions/user/:userId', controller.getGroupUserPermissions);
router.get('/:groupId/files/:fileId/permissions/role/:role', controller.getGroupFileRolePermissions);
router.get('/:groupId/files/:fileId/permissions/user/:userId', controller.getGroupFileUserPermissions);
router.patch('/:groupId/permissions/role/:role', controller.setGroupRolePermissions);
router.patch('/:groupId/permissions/user/:userId', controller.setGroupUserPermissions);
router.patch('/:groupId/files/:fileId/permissions/role/:role', controller.setGroupFileRolePermissions);
router.patch('/:groupId/files/:fileId/permissions/user/:userId', controller.setGroupFileUserPermissions);
router.post('/:groupId/leave', controller.leaveGroup);
router.post('/:groupId/transfer-ownership', controller.transferGroupOwnership);
router.post('/:groupId/invite', controller.inviteToGroup);


export default router;
