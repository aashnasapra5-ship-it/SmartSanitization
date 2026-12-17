import DashboardLayout from '../../layouts/DashboardLayout';

export const EMPLOYEE_NAV_ITEMS = [
  { to: '/employee/dashboard', label: 'Overview', icon: '📊', end: true },
  { to: '/employee/tasks', label: 'My Assigned Tasks', icon: '🧹' },
  { to: '/employee/profile', label: 'My Profile', icon: '👷' },
];

export function EmployeeShell({ children }) {
  return (
    <DashboardLayout navItems={EMPLOYEE_NAV_ITEMS} subtitle="Sanitation Field Portal">
      {children}
    </DashboardLayout>
  );
}

export default EmployeeShell;
