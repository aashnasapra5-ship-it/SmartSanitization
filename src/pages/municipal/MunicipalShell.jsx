import DashboardLayout from '../../layouts/DashboardLayout';

export const MUNICIPAL_NAV_ITEMS = [
  { to: '/municipal/dashboard', label: 'Overview', icon: '📊', end: true },
  { to: '/municipal/complaints', label: 'Manage Complaints', icon: '📋' },
  { to: '/municipal/employees', label: 'Sanitation Staff', icon: '👷' },
  { to: '/municipal/profile', label: 'Officer Profile', icon: '🏛️' },
];

export function MunicipalShell({ children }) {
  return (
    <DashboardLayout navItems={MUNICIPAL_NAV_ITEMS} subtitle="Municipal Sanitation Command">
      {children}
    </DashboardLayout>
  );
}

export default MunicipalShell;
