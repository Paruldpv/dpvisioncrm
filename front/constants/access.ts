import { AccessKey, Role } from "../types";

export const DEFAULT_ROLE_ACCESS: Record<Role, AccessKey[]> = {
  "Super Admin": [
    "profile", "my-hub", "tasks", "it-hub", "workspace", "salary", "leave",
    "crm-hub", "billing", "proposals", "agreements",
    "workforce", "hr-dashboard",
    // legacy keys kept for backward-compat with saved localStorage values
    "dashboard", "pipeline", "demo", "contacts", "leads", "user-management", "user-dashboard",
  ],
  Admin: [
    "profile", "my-hub", "tasks", "it-hub", "workspace", "salary", "leave",
    "crm-hub", "billing", "proposals", "agreements",
    "workforce", "hr-dashboard",
    "dashboard", "pipeline", "demo", "contacts", "leads", "user-management", "user-dashboard",
  ],
  Sales: [
    "profile", "my-hub", "tasks", "it-hub", "workspace", "salary", "leave",
    "crm-hub", "billing", "proposals", "agreements",
    "dashboard", "pipeline", "demo", "contacts", "leads",
  ],
  HR: ["profile", "my-hub", "tasks", "it-hub", "workspace", "salary", "leave", "hr-dashboard"],
  User: ["profile", "my-hub", "tasks", "it-hub", "workspace", "salary", "leave", "user-dashboard"],
};

export const getEffectiveAccess = (
  role: Role,
  allowedViews: AccessKey[] = [],
  deniedViews: AccessKey[] = [],
) => {
  const base = DEFAULT_ROLE_ACCESS[role] || [];
  const effective = new Set<AccessKey>(base);
  allowedViews.forEach((view) => effective.add(view));
  deniedViews.forEach((view) => effective.delete(view));
  return Array.from(effective);
};

export const ALL_ACCESS_KEYS: AccessKey[] = [
  "profile", "my-hub", "tasks", "it-hub", "workspace", "salary", "leave",
  "crm-hub", "billing", "proposals", "agreements",
  "workforce", "hr-dashboard",
  // legacy
  "dashboard", "pipeline", "demo", "contacts", "leads", "user-management", "user-dashboard",
];
