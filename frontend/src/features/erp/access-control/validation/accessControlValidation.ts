import type {
  CreateRoleInput,
  CreateUserInput,
  PermissionItem,
  UserBranchAccessInput,
  UserRoleAssignmentInput,
} from '../types/accessControl.types.ts';

export type ValidationErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCreateUserInput(input: CreateUserInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const email = input.email?.trim() ?? '';
  if (!email || !EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid work email address.';
  }
  const password = input.password ?? '';
  if (password.length < 8 || password.length > 128) {
    errors.password = 'Password must be between 8 and 128 characters.';
  }
  return errors;
}

export function validateCreateRoleInput(input: CreateRoleInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const code = input.code?.trim() ?? '';
  if (code.length < 2 || code.length > 64) {
    errors.code = 'Role code must be 2–64 characters.';
  }
  const name = input.name?.trim() ?? '';
  if (name.length < 2 || name.length > 120) {
    errors.name = 'Role name must be 2–120 characters.';
  }
  return errors;
}

export function validateRoleAssignments(
  assignments: readonly UserRoleAssignmentInput[]
): string | null {
  for (const item of assignments) {
    if (!item.role_id) return 'Each role assignment must select a role.';
    if (item.scope_type === 'branch' && !item.scope_id) {
      return 'Branch-scoped role assignments require a branch.';
    }
    if (item.scope_type === 'department' && !item.scope_id) {
      return 'Department-scoped role assignments require a department.';
    }
  }
  return null;
}

export function validateBranchAccesses(
  branches: readonly UserBranchAccessInput[]
): string | null {
  const seen = new Set<string>();
  let defaultCount = 0;
  for (const b of branches) {
    if (!b.branch_id) return 'Select a valid branch.';
    if (seen.has(b.branch_id)) return 'Duplicate branch assignment detected.';
    seen.add(b.branch_id);
    if (b.is_default) defaultCount += 1;
  }
  if (defaultCount > 1) {
    return 'Only one branch can be marked as the default branch.';
  }
  return null;
}

export function groupPermissionsByResource(
  permissions: readonly PermissionItem[]
): Array<{ resource: string; label: string; items: PermissionItem[] }> {
  const labels: Record<string, string> = {
    company: 'Organization — Company',
    branches: 'Organization — Branches',
    departments: 'Organization — Departments',
    designations: 'Organization — Designations',
    employees: 'Employees',
    users: 'Users',
    roles: 'Roles & Permissions',
    audit: 'Audit Logs',
  };

  const map = new Map<string, PermissionItem[]>();
  for (const p of permissions) {
    const list = map.get(p.resource) ?? [];
    list.push(p);
    map.set(p.resource, list);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([resource, items]) => ({
      resource,
      label: labels[resource] ?? resource.toUpperCase(),
      items: [...items].sort((a, b) => a.action.localeCompare(b.action)),
    }));
}
