import type { Metadata } from 'next';
import ErpEmployeesPage from '@/features/erp/employees/pages/ErpEmployeesPage';

export const metadata: Metadata = { title: 'Employees' };

export default function EmployeesRoutePage() {
  return <ErpEmployeesPage />;
}
