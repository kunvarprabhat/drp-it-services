export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Company {
  id: string;
  code: string;
  name: string;
  legal_name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  tax_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpdateCompanyInput {
  name?: string | null;
  legal_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  tax_id?: string | null;
}

export interface Branch {
  id: string;
  company_id: string;
  code: string;
  name: string;
  is_head_office: boolean;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  timezone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateBranchInput {
  code: string;
  name: string;
  is_head_office?: boolean;
  email?: string | null;
  phone?: string | null;
  address_line1?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  timezone?: string;
}

export interface UpdateBranchInput {
  name?: string | null;
  is_head_office?: boolean | null;
  email?: string | null;
  phone?: string | null;
  address_line1?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  timezone?: string | null;
}

export interface Department {
  id: string;
  company_id: string;
  branch_id: string | null;
  parent_department_id: string | null;
  code: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateDepartmentInput {
  code: string;
  name: string;
  branch_id?: string | null;
  parent_department_id?: string | null;
}

export interface UpdateDepartmentInput {
  name?: string | null;
  branch_id?: string | null;
  clear_branch?: boolean;
  parent_department_id?: string | null;
  clear_parent?: boolean;
}

export interface Designation {
  id: string;
  company_id: string;
  code: string;
  title: string;
  level: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateDesignationInput {
  code: string;
  title: string;
  level: number;
}

export interface UpdateDesignationInput {
  title?: string | null;
  level?: number | null;
}
