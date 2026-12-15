import DashboardLayout from '../../layouts/DashboardLayout';

export const CITIZEN_NAV_ITEMS = [
  { to: '/citizen/dashboard', label: 'Overview', icon: '📊', end: true },
  { to: '/citizen/report', label: 'Report Garbage', icon: '📋' },
  { to: '/citizen/complaints', label: 'My Complaints', icon: '📂' },
  { to: '/citizen/profile', label: 'My Profile', icon: '👤' },
];

export function CitizenShell({ children }) {
  return (
    <DashboardLayout navItems={CITIZEN_NAV_ITEMS} subtitle="Citizen Service Portal">
      {children}
    </DashboardLayout>
  );
}

export default CitizenShell;
