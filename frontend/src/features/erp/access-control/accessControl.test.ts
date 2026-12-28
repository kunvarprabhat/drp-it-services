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
