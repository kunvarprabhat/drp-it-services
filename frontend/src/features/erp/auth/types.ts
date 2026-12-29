export interface TokenPair {
  access_token: string;
  refresh_token?: string;
  token_type: string;
}

export interface AuthMe {
  user_id: string;
  email: string;
  is_company_admin: boolean;
  is_company_wide: boolean;
  roles: string[];
  permissions: string[];
  branch_ids: string[];
  department_ids: string[];
  default_branch_id: string | null;
  employee_id?: string | null;
  full_name?: string | null;
  profile_photo_url?: string | null;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string | null;
  data: T;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}
