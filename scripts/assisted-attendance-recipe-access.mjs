export async function authorizeAssistedAttendanceRecipe({ actorUid, projectId, read }) {
  const grant = await read("staffAccess/" + actorUid);
  return grant?.active === true && Array.isArray(grant.scopes) && grant.scopes.includes("attendance.manage") &&
    Array.isArray(grant.projectIds) && grant.projectIds.includes(projectId);
}
