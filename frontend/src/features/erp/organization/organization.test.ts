import assert from 'node:assert/strict';
import test from 'node:test';
import { tokenStore } from '../auth/tokenStore.ts';
import { organizationService } from './api/organizationService.ts';
import {
  validateBranchInput,
  validateCompanyInput,
  validateDepartmentInput,
  validateDesignationInput,
} from './validation/organizationValidation.ts';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('organization form validators enforce required fields, bounds, and self-parent check', () => {
  const coErr = validateCompanyInput({ name: 'A', legal_name: '', email: 'bad' });
  assert.ok(coErr.name);
  assert.ok(coErr.legal_name);
  assert.ok(coErr.email);
  assert.deepEqual(
    validateCompanyInput({ name: 'DRP IT Services', legal_name: 'DRP IT Services Pvt Ltd' }),
    {}
  );

  const brErr = validateBranchInput({ code: 'X', name: '', timezone: '' }, true);
  assert.ok(brErr.code);
  assert.ok(brErr.name);
  assert.ok(brErr.timezone);

  const deptErr = validateDepartmentInput(
    { name: 'Engineering', parent_department_id: 'd-1' },
    false,
    'd-1'
  );
  assert.match(deptErr.parent_department_id ?? '', /own parent/);

  const desigErr = validateDesignationInput({ code: 'SE', title: 'Engineer', level: 99 }, true);
  assert.match(desigErr.level ?? '', /between 1 and 50/);
});

test('company get and update send expected endpoints and payloads', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/erp/company') && init?.method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          id: 'c1',
          code: 'DRP',
          name: 'DRP IT Services',
          legal_name: 'DRP IT Services Pvt Ltd',
          email: 'contact@drpits.com',
          phone: null,
          website: 'https://drpits.com',
          tax_id: null,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      });
    }
    if (url.endsWith('/erp/company') && init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body));
      assert.equal(body.name, 'DRP IT Services Updated');
      return jsonResponse({
        success: true,
        data: {
          id: 'c1',
          code: 'DRP',
          name: body.name,
          legal_name: 'DRP IT Services Pvt Ltd',
          email: 'contact@drpits.com',
          phone: null,
          website: 'https://drpits.com',
          tax_id: null,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        },
      });
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const company = await organizationService.getCompany();
    assert.equal(company.code, 'DRP');
    const updated = await organizationService.updateCompany({ name: 'DRP IT Services Updated' });
    assert.equal(updated.name, 'DRP IT Services Updated');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('branches CRUD, pagination, and deactivate work without retrying POST/PATCH', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;
  let createAttempts = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/branches?page=2&page_size=10&active_only=true')) {
      return jsonResponse({
        success: true,
        data: { items: [], total: 12, page: 2, page_size: 10, total_pages: 2 },
      });
    }
    if (url.endsWith('/branches') && init?.method === 'POST') {
      createAttempts += 1;
      return jsonResponse({
        success: true,
        data: {
          id: 'b2',
          company_id: 'c1',
          code: 'BLR',
          name: 'Bengaluru',
          is_head_office: false,
          email: null,
          phone: null,
          address_line1: null,
          city: 'Bengaluru',
          state: 'KA',
          country: 'India',
          postal_code: null,
          timezone: 'Asia/Kolkata',
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      }, 201);
    }
    if (url.endsWith('/branches/b2/deactivate') && init?.method === 'POST') {
      return jsonResponse({
        success: true,
        data: {
          id: 'b2',
          company_id: 'c1',
          code: 'BLR',
          name: 'Bengaluru',
          is_head_office: false,
          email: null,
          phone: null,
          address_line1: null,
          city: 'Bengaluru',
          state: 'KA',
          country: 'India',
          postal_code: null,
          timezone: 'Asia/Kolkata',
          is_active: false,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        },
      });
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const page2 = await organizationService.listBranches({ page: 2, pageSize: 10, activeOnly: true });
    assert.equal(page2.page, 2);
    assert.equal(page2.total, 12);

    const created = await organizationService.createBranch({
      code: 'BLR',
      name: 'Bengaluru',
      timezone: 'Asia/Kolkata',
    });
    assert.equal(created.code, 'BLR');
    assert.equal(createAttempts, 1);

    const deactivated = await organizationService.deactivateBranch('b2');
    assert.equal(deactivated.is_active, false);
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('departments pass branch_id and X-Branch-Id and designations support CRUD + 403 error', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    if (url.includes('/departments?')) {
      assert.match(url, /branch_id=branch-ho/);
      assert.equal(headers.get('X-Branch-Id'), 'branch-ho');
      return jsonResponse({
        success: true,
        data: { items: [], total: 0, page: 1, page_size: 10, total_pages: 0 },
      });
    }
    if (url.endsWith('/designations') && init?.method === 'POST') {
      return jsonResponse({ detail: 'Insufficient permissions' }, 403);
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const depts = await organizationService.listDepartments({
      page: 1,
      pageSize: 10,
      branchId: 'branch-ho',
    });
    assert.equal(depts.total, 0);

    await assert.rejects(
      () => organizationService.createDesignation({ code: 'ARCH', title: 'Architect', level: 5 }),
      /Insufficient permissions/
    );
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});
