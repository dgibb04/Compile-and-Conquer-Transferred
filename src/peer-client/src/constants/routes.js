export const GROUP_ROUTES = {
  list: "groups",
  create: "groups/create",
  detail: (id = ":id") => `groups/${id}`,
  discover: "groups/discover",
  local: "groups/local",
  join: "groups/join",
  invite: (id = ":id") => `groups/${id}/invite`,
};
