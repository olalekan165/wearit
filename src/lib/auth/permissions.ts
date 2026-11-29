/**
 * What each staff role may do. Shared by server checks (requireAdmin) and the
 * admin navigation, so a hidden link and a refused action always agree.
 */
export const ROLES = ["owner", "manager"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
};

export type Permission =
  | "dashboard:view"
  | "catalog:edit"
  | "orders:view"
  | "orders:fulfil"
  | "staff:manage";

const MANAGER: Permission[] = [
  "dashboard:view",
  "catalog:edit",
  "orders:view",
  "orders:fulfil",
];

const PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set<Permission>([...MANAGER, "staff:manage"]),
  manager: new Set<Permission>(MANAGER),
};

export function can(admin: { role: Role }, permission: Permission) {
  return PERMISSIONS[admin.role].has(permission);
}
