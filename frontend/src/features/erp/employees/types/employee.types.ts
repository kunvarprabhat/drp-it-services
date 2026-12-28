export type Gender = 'male' | 'female' | 'non_binary' | 'prefer_not_to_say';
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern';
export type EmploymentStatus = 'active' | 'inactive' | 'terminated';

export interface Employee {
  id: string;
  company_id: string;
  employee_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  work_email: string | null;
  personal_email: string | null;
  phone: string;
  alternate_phone: string | null;
  date_of_birth: string | null;
  gender: Gender | null;
  joining_date: string;
  employment_type: EmploymentType;
  employment_status: EmploymentStatus;
  primary_branch_id: string;
  department_id: string | null;
  designation_id: string | null;
  manager_id: string | null;
  profile_photo_ref: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relation: string | null;
  termination_date: string | null;
  termination_reason: string | null;
  is_active: boolean;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export interface PaginatedEmployees {
  items: Employee[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateEmployeeInput {
  employee_code?: string | null;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  work_email?: string | null;
  personal_email?: string | null;
  phone: string;
  alternate_phone?: string | null;
  date_of_birth?: string | null;
  gender?: Gender | null;
  joining_date: string;
  employment_type: EmploymentType;
  primary_branch_id: string;
  department_id?: string | null;
  designation_id?: string | null;
  manager_id?: string | null;
  profile_photo_ref?: string | null;
  address_line1?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relation?: string | null;
}

export interface UpdateEmployeeInput {
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  work_email?: string | null;
  personal_email?: string | null;
  phone?: string | null;
  alternate_phone?: string | null;
  date_of_birth?: string | null;
  gender?: Gender | null;
  employment_type?: EmploymentType | null;
  primary_branch_id?: string | null;
  department_id?: string | null;
  clear_department?: boolean;
  designation_id?: string | null;
  clear_designation?: boolean;
  manager_id?: string | null;
  clear_manager?: boolean;
  profile_photo_ref?: string | null;
  address_line1?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relation?: string | null;
}

export interface TerminateEmployeeInput {
  termination_date: string;
  termination_reason?: string | null;
}

export interface ListEmployeesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: string | null;
  departmentId?: string | null;
  designationId?: string | null;
  employmentStatus?: EmploymentStatus | '';
  activeBranchId?: string | null;
}
