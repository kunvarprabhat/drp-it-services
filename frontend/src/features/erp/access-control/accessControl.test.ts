import assert from 'node:assert/strict';
import test from 'node:test';
import { tokenStore } from '../auth/tokenStore.ts';
import { accessControlService } from './api/accessControlService.ts';
import {
  groupPermissionsByResource,
  validateBranchAccesses,
  validateCreateRoleInput,
  validateCreateUserInput,
  validateRoleAssignments,
} from './validation/accessControlValidation.ts';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('access control validators check user, role, scope, branch access, and permission grouping', () => {
  const userErr = validateCreateUserInput({ email: 'bad', password: '123' });
  assert.ok(userErr.email);
  assert.ok(userErr.password);

  const roleErr = validateCreateRoleInput({ code: 'a', name: 'b', scope_type: 'branch' });
  assert.ok(roleErr.code);
  assert.ok(roleErr.name);

  assert.match(
    validateRoleAssignments([{ role_id: 'r1', scope_type: 'branch', scope_id: null }]) ?? '',
    /require a branch/
  );
  assert.match(
    validateRoleAssignments([{ role_id: 'r1', scope_type: 'department', scope_id: null }]) ?? '',
    /require a department/
  );
  assert.equal(
    validateRoleAssignments([{ role_id: 'r1', scope_type: 'company', scope_id: null }]),
    null
  );

  assert.match(
    validateBranchAccesses([
      { branch_id: 'b1', is_default: true, can_manage: false },
      { branch_id: 'b1', is_default: false, can_manage: false },
    ]) ?? '',
    /Duplicate branch/
  );
  assert.match(
    validateBranchAccesses([
      { branch_id: 'b1', is_default: true, can_manage: false },
      { branch_id: 'b2', is_default: true, can_manage: false },
    ]) ?? '',
    /Only one branch/
  );

  const grouped = groupPermissionsByResource([
    { id: 'p1', code: 'employees:read', resource: 'employees', action: 'read', description: null },
    { id: 'p2', code: 'audit:read', resource: 'audit', action: 'read', description: null },
  ]);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0]?.resource, 'audit');
  assert.equal(grouped[1]?.resource, 'employees');
});

test('user listing, creation, status toggle, role assignment, and branch assignment work', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;
  let postCalls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/users?page=1&page_size=10') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          items: [
            {
              id: 'u1',
              employee_id: null,
              email: 'admin@drpits.com',
              is_active: true,
              is_company_admin: true,
              last_login_at: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
            },
          ],
          total: 1,
          page: 1,
          page_size: 10,
          total_pages: 1,
        },
      });
    }
    if (url.endsWith('/users') && init?.method === 'POST') {
      postCalls += 1;
      return jsonResponse({
        success: true,
        data: {
          id: 'u2',
          employee_id: 'e1',
          email: 'hr@drpits.com',
          is_active: true,
          is_company_admin: false,
          last_login_at: null,
          created_at: '2026-01-02T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        },
      }, 201);
    }
    if (url.endsWith('/users/u2/status') && init?.method === 'PATCH') {
      return jsonResponse({
        success: true,
        data: {
          id: 'u2',
          employee_id: 'e1',
          email: 'hr@drpits.com',
          is_active: false,
          is_company_admin: false,
          last_login_at: null,
          created_at: '2026-01-02T00:00:00Z',
          updated_at: '2026-01-03T00:00:00Z',
        },
      });
    }
    if (url.endsWith('/users/u2/roles') && init?.method === 'PUT') {
      return jsonResponse({
        success: true,
        data: [
          {
            id: 'ur1',
            role_id: 'r1',
            role_code: 'hr_manager',
            role_name: 'HR Manager',
            scope_type: 'branch',
            scope_id: 'b1',
          },
        ],
      });
    }
    if (url.endsWith('/users/u2/branches') && init?.method === 'PUT') {
      return jsonResponse({
        success: true,
        data: [
          { id: 'uba1', user_id: 'u2', branch_id: 'b1', is_default: true, can_manage: false },
        ],
      });
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const users = await accessControlService.listUsers(1, 10);
    assert.equal(users.items.length, 1);

    const created = await accessControlService.createUser({
      email: 'hr@drpits.com',
      password: 'StrongPassword#2026',
      employee_id: 'e1',
    });
    assert.equal(created.id, 'u2');
    assert.equal(postCalls, 1);

    const deactivated = await accessControlService.updateUserStatus('u2', false);
    assert.equal(deactivated.is_active, false);

    const roles = await accessControlService.assignUserRoles('u2', [
      { role_id: 'r1', scope_type: 'branch', scope_id: 'b1' },
    ]);
    assert.equal(roles[0]?.role_code, 'hr_manager');

    const branches = await accessControlService.assignUserBranches('u2', [
      { branch_id: 'b1', is_default: true, can_manage: false },
    ]);
    assert.equal(branches[0]?.branch_id, 'b1');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('roles, permissions, and 403 unauthorized errors work cleanly', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/roles') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: [
          {
            id: 'r1',
            code: 'hr_manager',
            name: 'HR Manager',
            description: 'Manage employees',
            scope_type: 'branch',
            is_system: true,
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
          },
        ],
      });
    }
    if (url.endsWith('/permissions') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: [
          {
            id: 'p1',
            code: 'employees:read',
            resource: 'employees',
            action: 'read',
            description: 'Read employees',
          },
        ],
      });
    }
    if (url.endsWith('/roles/r1/permissions') && init?.method === 'PUT') {
      return jsonResponse({ detail: 'Cannot assign permissions you do not hold' }, 403);
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const roles = await accessControlService.listRoles();
    assert.equal(roles[0]?.code, 'hr_manager');

    const perms = await accessControlService.listPermissions();
    assert.equal(perms[0]?.code, 'employees:read');

    await assert.rejects(
      () => accessControlService.updateRolePermissions('r1', ['roles:manage']),
      /Cannot assign permissions you do not hold/
    );
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('F12 RBAC read endpoints load user roles, user branches, and role permissions', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/users/u2/roles') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: [
          {
            id: 'ur1',
            role_id: 'r1',
            role_code: 'hr_manager',
            role_name: 'HR Manager',
            scope_type: 'branch',
            scope_id: 'b1',
          },
        ],
      });
    }
    if (url.endsWith('/users/u2/branches') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: [
          { id: 'uba1', user_id: 'u2', branch_id: 'b1', is_default: true, can_manage: false },
        ],
      });
    }
    if (url.endsWith('/roles/r1/permissions') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: [
          {
            id: 'p1',
            code: 'employees:read',
            resource: 'employees',
            action: 'read',
            description: 'Read employees',
          },
        ],
      });
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const userRoles = await accessControlService.getUserRoles('u2');
    assert.equal(userRoles.length, 1);
    assert.equal(userRoles[0]?.role_code, 'hr_manager');

    const userBranches = await accessControlService.getUserBranches('u2');
    assert.equal(userBranches.length, 1);
    assert.equal(userBranches[0]?.branch_id, 'b1');

    const rolePerms = await accessControlService.getRolePermissions('r1');
    assert.equal(rolePerms.length, 1);
    assert.equal(rolePerms[0]?.code, 'employees:read');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('F12.1 user filtering, profile update, role update, and role deactivate work', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/users?') && init?.method === 'GET') {
      assert.match(url, /search=admin/);
      assert.match(url, /is_active=true/);
      assert.match(url, /branch_id=b1/);
      return jsonResponse({
        success: true,
        data: { items: [], total: 0, page: 1, page_size: 10, total_pages: 0 },
      });
    }
    if (url.endsWith('/users/u2') && init?.method === 'PATCH') {
      return jsonResponse({
        success: true,
        data: {
          id: 'u2',
          employee_id: null,
          email: 'updated@drpits.com',
          is_active: true,
          is_company_admin: false,
          last_login_at: null,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        },
      });
    }
    if (url.endsWith('/roles/r2') && init?.method === 'PATCH') {
      return jsonResponse({
        success: true,
        data: {
          id: 'r2',
          code: 'ops_lead',
          name: 'Operations Lead',
          description: 'Updated',
          scope_type: 'branch',
          is_system: false,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
      });
    }
    if (url.endsWith('/roles/r2/deactivate') && init?.method === 'POST') {
      return jsonResponse({
        success: true,
        data: {
          id: 'r2',
          code: 'ops_lead',
          name: 'Operations Lead',
          description: 'Updated',
          scope_type: 'branch',
          is_system: false,
          is_active: false,
          created_at: '2026-01-01T00:00:00Z',
        },
      });
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const filtered = await accessControlService.listUsers(1, 10, {
      search: 'admin',
      isActive: true,
      branchId: 'b1',
    });
    assert.equal(filtered.total, 0);

    const updatedUser = await accessControlService.updateUser('u2', {
      email: 'updated@drpits.com',
      clear_employee_id: true,
    });
    assert.equal(updatedUser.email, 'updated@drpits.com');

    const updatedRole = await accessControlService.updateRole('r2', {
      name: 'Operations Lead',
      description: 'Updated',
    });
    assert.equal(updatedRole.name, 'Operations Lead');

    const deactivatedRole = await accessControlService.deactivateRole('r2');
    assert.equal(deactivatedRole.is_active, false);
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});
