import type { AuthMe } from './auth/types.ts';
import type { ErpBranchOption, ErpNavItem } from './types.ts';

export const ERP_ROUTES = {
  login: '/erp/login',
  forgotPassword: '/erp/forgot-password',
  resetPassword: '/erp/reset-password',
  setupAccount: '/erp/setup-account',
  dashboard: '/erp',
  organization: '/erp/organization',
  employees: '/erp/employees',
  users: '/erp/users',
  roles: '/erp/roles',
  auditLogs: '/erp/audit-logs',
  emailDashboard: '/erp/emails',
  emailProviders: '/erp/emails/providers',
  emailTemplates: '/erp/emails/templates',
  emailRecipients: '/erp/emails/recipients',
  emailCompose: '/erp/emails/compose',
  emailDeliveries: '/erp/emails/deliveries',
  settings: '/erp/settings',
} as const;

export const ERP_NAV_ITEMS: readonly ErpNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: ERP_ROUTES.dashboard, icon: 'dashboard' },
  {
    id: 'organization',
    label: 'Organization',
    href: ERP_ROUTES.organization,
    icon: 'organization',
    requiredPermissions: [
      'company:read',
      'branches:read',
      'departments:read',
      'designations:read',
    ],
  },
  {
    id: 'employees',
    label: 'Employees',
    href: ERP_ROUTES.employees,
    icon: 'employees',
    requiredPermissions: ['employees:read'],
  },
  {
    id: 'users',
    label: 'User Management',
    href: ERP_ROUTES.users,
    icon: 'users',
    requiredPermissions: ['users:read'],
  },
  {
    id: 'roles',
    label: 'Roles & Permissions',
    href: ERP_ROUTES.roles,
    icon: 'roles',
    requiredPermissions: ['roles:manage'],
  },
  {
    id: 'audit',
    label: 'Audit Logs',
    href: ERP_ROUTES.auditLogs,
    icon: 'audit',
    requiredPermissions: ['audit:read'],
  },
  {
    id: 'email-dashboard',
    label: 'Email Dashboard',
    href: ERP_ROUTES.emailDashboard,
    icon: 'email',
    requiredPermissions: ['emails:read'],
    children: [
      {
        id: 'email-providers',
        label: 'Email Providers',
        href: ERP_ROUTES.emailProviders,
        icon: 'email',
        requiredPermissions: ['emails:read'],
      },
      {
        id: 'email-templates',
        label: 'Email Templates',
        href: ERP_ROUTES.emailTemplates,
        icon: 'email',
        requiredPermissions: ['emails:read'],
      },
      {
        id: 'email-recipients',
        label: 'Email Recipients',
        href: ERP_ROUTES.emailRecipients,
        icon: 'email',
        requiredPermissions: ['emails:read'],
      },
      {
        id: 'email-compose',
        label: 'Compose Email',
        href: ERP_ROUTES.emailCompose,
        icon: 'email',
        requiredPermissions: ['emails:send'],
      },
      {
        id: 'email-deliveries',
        label: 'Delivery History',
        href: ERP_ROUTES.emailDeliveries,
        icon: 'email',
        requiredPermissions: ['emails:read'],
      },
    ],
  },
  { id: 'settings', label: 'Settings', href: ERP_ROUTES.settings, icon: 'settings' },
];

export function filterNavItemsForUser(
  items: readonly ErpNavItem[],
  user: Pick<AuthMe, 'is_company_admin' | 'permissions'> | null
): ErpNavItem[] {
  if (!user) return [];
  const isAllowed = (item: ErpNavItem) => {
    if (!item.requiredPermissions || item.requiredPermissions.length === 0) {
      return true;
    }
    if (user.is_company_admin) {
      return true;
    }
    return item.requiredPermissions.some((perm) => user.permissions.includes(perm));
  };
  return items.filter(isAllowed).map((item) => {
    if (!item.children || item.children.length === 0) return item;
    return {
      ...item,
      children: item.children.filter(isAllowed),
    };
  });
}

export const ERP_PLACEHOLDER_BRANCHES: readonly ErpBranchOption[] = [
  { id: 'all', code: 'ALL', name: 'All Branches (Company-Wide)' },
  { id: 'ho-placeholder', code: 'HO', name: 'DRP IT Services — Head Office', isHeadOffice: true },
];
