import type {
  CreateBranchInput,
  CreateDepartmentInput,
  CreateDesignationInput,
  UpdateBranchInput,
  UpdateCompanyInput,
  UpdateDepartmentInput,
  UpdateDesignationInput,
} from '../types/organization.types.ts';

export type ValidationErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkLength(
  val: string | null | undefined,
  min: number,
  max: number,
  label: string
): string | null {
  if (val == null) return null;
  const trimmed = val.trim();
  if (trimmed.length < min) return `${label} must be at least ${min} characters.`;
  if (trimmed.length > max) return `${label} must be at most ${max} characters.`;
  return null;
}

export function validateCompanyInput(input: UpdateCompanyInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const nameErr = checkLength(input.name, 2, 160, 'Company name');
  if (!input.name?.trim()) errors.name = 'Company name is required.';
  else if (nameErr) errors.name = nameErr;

  const legalErr = checkLength(input.legal_name, 2, 200, 'Legal name');
  if (!input.legal_name?.trim()) errors.legal_name = 'Legal name is required.';
  else if (legalErr) errors.legal_name = legalErr;

  if (input.email?.trim() && !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  const phoneErr = checkLength(input.phone, 0, 32, 'Phone');
  if (phoneErr) errors.phone = phoneErr;

  return errors;
}

export function validateBranchInput(
  input: CreateBranchInput | UpdateBranchInput,
  isCreate: boolean
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (isCreate) {
    const code = (input as CreateBranchInput).code?.trim() ?? '';
    if (!code) errors.code = 'Branch code is required.';
    else {
      const codeErr = checkLength(code, 2, 32, 'Branch code');
      if (codeErr) errors.code = codeErr;
    }
  }

  const name = input.name?.trim() ?? '';
  if (!name) errors.name = 'Branch name is required.';
  else {
    const nameErr = checkLength(name, 2, 160, 'Branch name');
    if (nameErr) errors.name = nameErr;
  }

  if (input.email?.trim() && !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Enter a valid branch email.';
  }

  const tz = input.timezone?.trim() ?? '';
  if (isCreate && !tz) errors.timezone = 'Timezone is required.';
  else if (tz) {
    const tzErr = checkLength(tz, 2, 64, 'Timezone');
    if (tzErr) errors.timezone = tzErr;
  }

  return errors;
}

export function validateDepartmentInput(
  input: CreateDepartmentInput | UpdateDepartmentInput,
  isCreate: boolean,
  editingId?: string
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (isCreate) {
    const code = (input as CreateDepartmentInput).code?.trim() ?? '';
    if (!code) errors.code = 'Department code is required.';
    else {
      const codeErr = checkLength(code, 2, 32, 'Department code');
      if (codeErr) errors.code = codeErr;
    }
  }

  const name = input.name?.trim() ?? '';
  if (!name) errors.name = 'Department name is required.';
  else {
    const nameErr = checkLength(name, 2, 160, 'Department name');
    if (nameErr) errors.name = nameErr;
  }

  if (editingId && input.parent_department_id === editingId) {
    errors.parent_department_id = 'A department cannot be its own parent.';
  }

  return errors;
}

export function validateDesignationInput(
  input: CreateDesignationInput | UpdateDesignationInput,
  isCreate: boolean
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (isCreate) {
    const code = (input as CreateDesignationInput).code?.trim() ?? '';
    if (!code) errors.code = 'Designation code is required.';
    else {
      const codeErr = checkLength(code, 2, 32, 'Designation code');
      if (codeErr) errors.code = codeErr;
    }
  }

  const title = input.title?.trim() ?? '';
  if (!title) errors.title = 'Designation title is required.';
  else {
    const titleErr = checkLength(title, 2, 160, 'Designation title');
    if (titleErr) errors.title = titleErr;
  }

  const level = input.level;
  if (level == null || !Number.isInteger(level) || level < 1 || level > 50) {
    errors.level = 'Level must be an integer between 1 and 50.';
  }

  return errors;
}
