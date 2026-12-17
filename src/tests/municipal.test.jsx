import { describe, test, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAppAt } from './testUtils';
import { isComplaintInOfficerJurisdiction } from '../utils/helpers';
import { loginUser, restoreAuthSession } from '../services/authService';
import { mockComplaints, ROLES } from '../data/mockData';

describe('Municipal Assignment, Verification & Jurisdiction Tests (Tests 5 & 7)', () => {
  const bangaloreComplaint = mockComplaints.find((c) => c.id === 'SS-20240823-GH78');
  const unauthorizedLocalityComplaint = mockComplaints.find((c) => c.id === 'SS-20240826-MN22');
  const otherCityComplaint = mockComplaints.find((c) => c.id === 'SS-20240825-KL11');

  test('5. Municipal employee assignment: validates empty selection, enforces jurisdiction, and assigns employee & vehicle', async () => {
    const user = userEvent.setup();
    await loginUser({
      email: 'officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });

    const listView = renderAppAt('/municipal/complaints');
    expect(await screen.findAllByText('SS-20240823-GH78')).not.toHaveLength(0);
    expect(screen.queryByText('SS-20240825-KL11')).not.toBeInTheDocument();
    expect(screen.queryByText('SS-20240826-MN22')).not.toBeInTheDocument();
    listView.unmount();

    const blockedDetailView = renderAppAt('/municipal/complaints/SS-20240825-KL11');
    expect(await screen.findByText(/Outside Authorized Area/i)).toBeInTheDocument();
    blockedDetailView.unmount();

    const blockedLocalityView = renderAppAt('/municipal/complaints/SS-20240826-MN22');
    expect(await screen.findByText(/Outside Authorized Area/i)).toBeInTheDocument();
    blockedLocalityView.unmount();

    renderAppAt('/municipal/complaints/SS-20240823-GH78');
    expect(await screen.findByRole('heading', { name: /Complaint Inspection & Dispatch/i })).toBeInTheDocument();
    expect(await screen.findByText('SS-20240823-GH78')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Assign Task to Employee/i }));
    expect(await screen.findByText(/Please select a sanitation employee to assign/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Sanitation Employee/i), 'E004');
    expect(screen.getByLabelText(/Collection Vehicle/i)).toHaveValue('KA-04-TK-5566');

    await user.click(screen.getByRole('button', { name: /Assign Task to Employee/i }));
    expect(
      await screen.findByText(/Complaint SS-20240823-GH78 assigned to Kavitha R/i)
    ).toBeInTheDocument();

    const saved = JSON.parse(localStorage.getItem('smartsanitization_complaints') || '[]');
    const updated = saved.find((c) => c.id === 'SS-20240823-GH78');
    expect(updated.status).toBe('Assigned');
    expect(updated.assignedEmployee).toBe('Kavitha R');
    expect(updated.vehicle).toBe('KA-04-TK-5566');
  });

  test('7. Municipal verification: inspects completion evidence, rejects with reason, and approves to Resolved', async () => {
    const user = userEvent.setup();
    const seeded = mockComplaints.map((c) =>
      c.id === 'SS-20240822-EF56'
        ? {
            ...c,
            status: 'Awaiting Verification',
            afterImage: 'data:image/png;base64,iVBORw0KGgo=',
            completionNote: 'Cleared roadside debris.',
            submittedForVerificationAt: new Date().toISOString(),
          }
        : c
    );
    localStorage.setItem('smartsanitization_complaints', JSON.stringify(seeded));

    await loginUser({
      email: 'officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });
    const first = renderAppAt('/municipal/complaints/SS-20240822-EF56');

    expect(await screen.findByText(/Cleared roadside debris\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reject & Return/i }));
    await user.type(screen.getByLabelText(/Rejection Reason/i), 'Corner rubble still remaining');
    await user.click(screen.getByRole('button', { name: /Confirm Rejection/i }));

    expect(await screen.findByText(/Completion proof rejected/i)).toBeInTheDocument();
    let stored = JSON.parse(localStorage.getItem('smartsanitization_complaints') || '[]');
    expect(stored.find((c) => c.id === 'SS-20240822-EF56').status).toBe('In Progress');
    first.unmount();

    stored = stored.map((c) =>
      c.id === 'SS-20240822-EF56' ? { ...c, status: 'Awaiting Verification' } : c
    );
    localStorage.setItem('smartsanitization_complaints', JSON.stringify(stored));

    renderAppAt('/municipal/complaints/SS-20240822-EF56');
    await user.click(await screen.findByRole('button', { name: /Approve & Mark Resolved/i }));

    expect(
      await screen.findByText(/Complaint SS-20240822-EF56 has been verified and marked Resolved/i)
    ).toBeInTheDocument();
    const finalStored = JSON.parse(localStorage.getItem('smartsanitization_complaints') || '[]');
    expect(finalStored.find((c) => c.id === 'SS-20240822-EF56').status).toBe('Resolved');
  });

  test('denies access when officer is missing assignedCity', () => {
    expect(
      isComplaintInOfficerJurisdiction(bangaloreComplaint, {
        id: 'MUN-TEST-1',
        role: ROLES.MUNICIPAL,
        authorizedAreas: ['Jayanagar'],
      })
    ).toBe(false);
  });

  test('denies access when officer is missing authorizedAreas', () => {
    expect(
      isComplaintInOfficerJurisdiction(bangaloreComplaint, {
        id: 'MUN-TEST-2',
        role: ROLES.MUNICIPAL,
        assignedCity: 'Bangalore',
      })
    ).toBe(false);
  });

  test('denies access when officer has an empty authorizedAreas list', () => {
    expect(
      isComplaintInOfficerJurisdiction(bangaloreComplaint, {
        id: 'MUN-TEST-3',
        role: ROLES.MUNICIPAL,
        assignedCity: 'Bangalore',
        authorizedAreas: [],
      })
    ).toBe(false);
    expect(
      isComplaintInOfficerJurisdiction(bangaloreComplaint, {
        id: 'MUN-TEST-4',
        role: ROLES.MUNICIPAL,
        assignedCity: 'Bangalore',
        authorizedAreas: ['   '],
      })
    ).toBe(false);
  });

  test('denies complaint from another city and unauthorized locality, allows authorized locality', () => {
    const officer = {
      id: 'MUN-201',
      role: ROLES.MUNICIPAL,
      assignedCity: 'Bangalore',
      authorizedAreas: ['Koramangala', 'Jayanagar'],
    };
    expect(isComplaintInOfficerJurisdiction(otherCityComplaint, officer)).toBe(false);
    expect(isComplaintInOfficerJurisdiction(unauthorizedLocalityComplaint, officer)).toBe(false);
    expect(isComplaintInOfficerJurisdiction(bangaloreComplaint, officer)).toBe(true);
  });

  test('migrates older saved municipal account missing authorizedAreas while preserving info, password, and valid existing areas', async () => {
    await loginUser({
      email: 'officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });

    const savedUsers = JSON.parse(localStorage.getItem('smartsanitization_users') || '[]');
    const legacyUsers = savedUsers.map((u) => {
      if (u.id === 'MUN-201') {
        const { authorizedAreas: _removed, ...withoutAreas } = u;
        return {
          ...withoutAreas,
          fullName: 'Meera Legacy',
          phone: '9999888877',
          assignedCity: 'Bangalore',
        };
      }
      if (u.id === 'MUN-202') {
        return { ...u, assignedCity: 'Chennai', authorizedAreas: ['Adyar'] };
      }
      return u;
    });
    localStorage.setItem('smartsanitization_users', JSON.stringify(legacyUsers));

    const restored = await restoreAuthSession();
    expect(restored.user.fullName).toBe('Meera Legacy');
    expect(restored.user.phone).toBe('9999888877');
    expect(restored.user.assignedCity).toBe('Bangalore');
    expect(restored.user.authorizedAreas).toContain('Jayanagar');

    const reLogin = await loginUser({
      email: 'officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });
    expect(reLogin.user.authorizedAreas).toContain('Koramangala');

    const afterUsers = JSON.parse(localStorage.getItem('smartsanitization_users') || '[]');
    expect(afterUsers.find((u) => u.id === 'MUN-202').authorizedAreas).toEqual(['Adyar']);
  });

  test('blocks direct detail route and empties list when logged-in officer lacks valid authorizedAreas', async () => {
    await loginUser({
      email: 'officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });

    const users = JSON.parse(localStorage.getItem('smartsanitization_users') || '[]');
    const baseOfficer = users.find((u) => u.id === 'MUN-201');
    users.push({
      ...baseOfficer,
      id: 'MUN-999',
      email: 'mysore.officer@smartsanitization.gov.in',
      fullName: 'Restricted Officer',
      jurisdiction: 'Mysore Zone',
      assignedCity: 'Mysore',
      authorizedAreas: [],
    });
    localStorage.setItem('smartsanitization_users', JSON.stringify(users));

    await loginUser({
      email: 'mysore.officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });

    const listView = renderAppAt('/municipal/complaints');
    expect(await screen.findByText(/No complaints in Mysore Zone/i)).toBeInTheDocument();
    listView.unmount();

    const detailView = renderAppAt('/municipal/complaints/SS-20240823-GH78');
    expect(await screen.findByText(/Outside Authorized Area/i)).toBeInTheDocument();
    detailView.unmount();
  });
});
