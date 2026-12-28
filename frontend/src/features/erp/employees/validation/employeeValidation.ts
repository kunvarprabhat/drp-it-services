import type {
  CreateEmployeeInput,
  TerminateEmployeeInput,
  UpdateEmployeeInput,
} from '../types/employee.types.ts';

export type ValidationErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmployeeInput(
  input: Partial<CreateEmployeeInput & UpdateEmployeeInput>,
  isCreate: boolean,
  editingId?: string
): ValidationErrors {
  const errors: ValidationErrors = {};

  if (isCreate) {
    const code = input.employee_code?.trim() ?? '';
    if (!code) errors.employee_code = 'Employee code is required.';
    else if (code.length < 2 || code.length > 32) {
      errors.employee_code = 'Employee code must be 2–32 characters.';
    }
  }

  const first = input.first_name?.trim() ?? '';
  if (!first) errors.first_name = 'First name is required.';
  else if (first.length > 80) errors.first_name = 'First name must be at most 80 characters.';

  const last = input.last_name?.trim() ?? '';
  if (!last) errors.last_name = 'Last name is required.';
  else if (last.length > 80) errors.last_name = 'Last name must be at most 80 characters.';

  const phone = input.phone?.trim() ?? '';
  if (!phone) errors.phone = 'Phone number is required.';
  else if (phone.length < 5 || phone.length > 32) {
    errors.phone = 'Phone number must be 5–32 characters.';
  }

  if (input.work_email?.trim() && !EMAIL_RE.test(input.work_email.trim())) {
    errors.work_email = 'Enter a valid work email.';
  }
  if (input.personal_email?.trim() && !EMAIL_RE.test(input.personal_email.trim())) {
    errors.personal_email = 'Enter a valid personal email.';
  }

  if (isCreate && !input.joining_date?.trim()) {
    errors.joining_date = 'Joining date is required.';
  }

  if (!input.primary_branch_id?.trim()) {
    errors.primary_branch_id = 'Primary branch is required.';
  }

  if (editingId && input.manager_id === editingId) {
    errors.manager_id = 'An employee cannot be their own manager.';
  }

  return errors;
}

export function validateTerminateInput(input: TerminateEmployeeInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.termination_date?.trim()) {
    errors.termination_date = 'Termination date is required.';
  }
  return errors;
}
