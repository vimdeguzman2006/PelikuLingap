// A superadmin can do everything an admin can
export function isAdminRole(user) {
  return Boolean(user) && (user.role === "admin" || user.role === "superadmin");
}