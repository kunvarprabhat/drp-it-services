import assert from 'node:assert/strict';
import test from 'node:test';
import { tokenStore } from '../auth/tokenStore.ts';
import { employeeService } from './api/employeeService.ts';
import {
  validateEmployeeInput,
  validateTerminateInput,
} from './validation/employeeValidation.ts';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const SAMPLE_EMPLOYEE = {
  id: 'e-1',
  company_id: 'c-1',
  employee_code: 'DRP-001',
  first_name: 'Aarav',
  middle_name: null,
  last_name: 'Sharma',
  work_email: 'aarav@drpits.com',
  personal_email: null,
  phone: '+919876543210',
  alternate_phone: null,
  date_of_birth: null,
  gender: 'male',
  joining_date: '2026-01-15',
  employment_type: 'full_time',
  employment_status: 'active',
  primary_branch_id: 'b-1',
  department_id: 'd-1',
  designation_id: 'des-1',
  manager_id: null,
  profile_photo_ref: null,
  address_line1: null,
  city: 'Bengaluru',
  state: 'KA',
  country: 'India',
  postal_code: null,
  emergency_contact_name: null,
  emergency_contact_phone: null,
  emergency_contact_relation: null,
  termination_date: null,
  termination_reason: null,
  is_active: true,
  created_at: '2026-01-15T00:00:00Z',
  created_by: 'u-1',
  updated_at: '2026-01-15T00:00:00Z',
  updated_by: 'u-1',
};

test('employee validation enforces required fields, email format, self-manager check, and termination date', () => {
  const createErrors = validateEmployeeInput(
    {
      employee_code: 'A',
      first_name: '',
      last_name: '',
      phone: '123',
      work_email: 'bad-email',
      joining_date: '',
      primary_branch_id: '',
    },
    true
  );
  assert.ok(createErrors.employee_code);
  assert.ok(createErrors.first_name);
  assert.ok(createErrors.last_name);
  assert.ok(createErrors.phone);
  assert.ok(createErrors.work_email);
  assert.ok(createErrors.joining_date);
  assert.ok(createErrors.primary_branch_id);

  // employee_code is optional for backend auto-generation
  const autoCodeErrors = validateEmployeeInput(
    {
      employee_code: '',
      first_name: 'Aarav',
      last_name: 'Sharma',
      phone: '+919876543210',
      joining_date: '2026-01-15',
      primary_branch_id: 'b-1',
    },
    true
  );
  assert.equal(autoCodeErrors.employee_code, undefined);

  const selfManagerErrors = validateEmployeeInput(
    {
      first_name: 'Aarav',
      last_name: 'Sharma',
      phone: '+919876543210',
      primary_branch_id: 'b-1',
      manager_id: 'e-1',
    },
    false,
    'e-1'
  );
  assert.match(selfManagerErrors.manager_id ?? '', /own manager/);

  const termErrors = validateTerminateInput({ termination_date: '' });
  assert.ok(termErrors.termination_date);
});

test('listEmployees sends pagination, search, filters, and X-Branch-Id', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    assert.match(url, /page=2/);
    assert.match(url, /page_size=10/);
    assert.match(url, /search=Aarav/);
    assert.match(url, /branch_id=b-1/);
    assert.match(url, /department_id=d-1/);
    assert.match(url, /designation_id=des-1/);
    assert.match(url, /employment_status=active/);
    assert.equal(headers.get('X-Branch-Id'), 'b-1');

    return jsonResponse({
      success: true,
      data: {
        items: [SAMPLE_EMPLOYEE],
        total: 1,
        page: 2,
        page_size: 10,
        total_pages: 1,
      },
    });
  }) as typeof fetch;

  try {
    const res = await employeeService.listEmployees({
      page: 2,
      pageSize: 10,
      search: 'Aarav',
      branchId: 'b-1',
      departmentId: 'd-1',
      designationId: 'des-1',
      employmentStatus: 'active',
      activeBranchId: 'b-1',
    });
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0]?.employee_code, 'DRP-001');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('create, get, update, deactivate, reactivate, and terminate work and never retry POST/PATCH', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;
  let createCalls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/employees') && init?.method === 'POST') {
      createCalls += 1;
      return jsonResponse({ success: true, data: SAMPLE_EMPLOYEE }, 201);
    }
    if (url.endsWith('/employees/e-1') && init?.method === 'GET') {
      return jsonResponse({ success: true, data: SAMPLE_EMPLOYEE });
    }
    if (url.endsWith('/employees/e-1') && init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body));
      assert.equal(body.clear_department, true);
      return jsonResponse({
        success: true,
        data: { ...SAMPLE_EMPLOYEE, department_id: null },
      });
    }
    if (url.endsWith('/employees/e-1/deactivate') && init?.method === 'POST') {
      return jsonResponse({
        success: true,
        data: { ...SAMPLE_EMPLOYEE, is_active: false, employment_status: 'inactive' },
      });
    }
    if (url.endsWith('/employees/e-1/reactivate') && init?.method === 'POST') {
      return jsonResponse({
        success: true,
        data: { ...SAMPLE_EMPLOYEE, is_active: true, employment_status: 'active' },
      });
    }
    if (url.endsWith('/employees/e-1/terminate') && init?.method === 'POST') {
      return jsonResponse({
        success: true,
        data: {
          ...SAMPLE_EMPLOYEE,
          is_active: false,
          employment_status: 'terminated',
          termination_date: '2026-12-31',
        },
      });
    }
    throw new Error(`Unexpected request: ${init?.method} ${url}`);
  }) as typeof fetch;

  try {
    const created = await employeeService.createEmployee({
      employee_code: 'DRP-001',
      first_name: 'Aarav',
      last_name: 'Sharma',
      phone: '+919876543210',
      joining_date: '2026-01-15',
      employment_type: 'full_time',
      primary_branch_id: 'b-1',
    });
    assert.equal(created.id, 'e-1');
    assert.equal(createCalls, 1);

    const fetched = await employeeService.getEmployee('e-1', 'b-1');
    assert.equal(fetched.employee_code, 'DRP-001');

    const updated = await employeeService.updateEmployee('e-1', {
      department_id: null,
      clear_department: true,
    });
    assert.equal(updated.department_id, null);

    const deactivated = await employeeService.deactivateEmployee('e-1', 'b-1');
    assert.equal(deactivated.is_active, false);

    const reactivated = await employeeService.reactivateEmployee('e-1', 'b-1');
    assert.equal(reactivated.is_active, true);

    const terminated = await employeeService.terminateEmployee('e-1', {
      termination_date: '2026-12-31',
      termination_reason: 'Resigned',
    });
    assert.equal(terminated.employment_status, 'terminated');
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});

test('employee API surfaces 403 forbidden and 409 duplicate errors cleanly', async () => {
  tokenStore.setTokens('acc-1', 'ref-1');
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === 'POST') {
      return jsonResponse({ detail: 'Employee code already exists' }, 409);
    }
    return jsonResponse({ detail: 'Missing employees:read permission' }, 403);
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => employeeService.listEmployees({}),
      /Missing employees:read permission/
    );
    await assert.rejects(
      () =>
        employeeService.createEmployee({
          employee_code: 'DRP-001',
          first_name: 'A',
          last_name: 'B',
          phone: '123456',
          joining_date: '2026-01-01',
          employment_type: 'full_time',
          primary_branch_id: 'b-1',
        }),
      /Employee code already exists/
    );
  } finally {
    globalThis.fetch = originalFetch;
    tokenStore.clear();
  }
});
