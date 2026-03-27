import * as service from './groups.service.js';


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

export async function getDefaultRolePermissions(req, res) {
  return service.getDefaultRolePermissionsController(req, res);
}

export async function transferGroupOwnership(req, res) {
  return service.transferGroupOwnership(req, res);
}

export async function inviteToGroup(req, res) {
  return service.inviteToGroup(req, res);
}

export async function acceptGroupInvitation(req, res) {
  return service.acceptGroupInvitation(req, res);
}

export async function previewGroupInvitation(req, res) {
  return service.previewGroupInvitation(req, res);
}

export async function updateMemberRole(req, res) {
  return service.updateMemberRole(req, res);
}

export async function removeMember(req, res) {
  return service.removeMember(req, res);
}

export async function deleteGroup(req, res) {
  return service.deleteGroup(req, res);
}

export async function listGroupFiles(req, res) {
  return service.listGroupFiles(req, res);
}

export async function setGroupRolePermissions(req, res) {
  return service.setGroupRolePermissions(req, res);
}

export async function setGroupUserPermissions(req, res) {
  return service.setGroupUserPermissions(req, res);
}

export async function setGroupFileRolePermissions(req, res) {
  return service.setGroupFileRolePermissions(req, res);
}

export async function setGroupFileUserPermissions(req, res) {
  return service.setGroupFileUserPermissions(req, res);
}

export async function getGroupRolePermissions(req, res) {
  return service.getGroupRolePermissions(req, res);
}

export async function getMyGroupPermissions(req, res) {
  return service.getMyGroupPermissions(req, res);
}

export async function getGroupUserPermissions(req, res) {
  return service.getGroupUserPermissions(req, res);
}

export async function getGroupFileRolePermissions(req, res) {
  return service.getGroupFileRolePermissions(req, res);
}

export async function getGroupFileUserPermissions(req, res) {
  return service.getGroupFileUserPermissions(req, res);
}

export async function discoverGroups(req, res) {
  return service.discoverGroups(req, res);
}

export async function pingGroupService(req, res) {
  return service.pingGroupService(req, res);
}
