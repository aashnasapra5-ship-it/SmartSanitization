import { describe, test, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAppAt } from './testUtils';
import { loginUser } from '../services/authService';
import { mockComplaints, ROLES } from '../data/mockData';

async function seedAuthSession(email, password, expectedRole) {
  await loginUser({ email, password, expectedRole });
}

describe('Municipal Officer Portal', () => {
  test('5. Municipal employee assignment: validates empty selection and assigns employee & vehicle', async () => {
    const user = userEvent.setup();
    await seedAuthSession('officer@smartsanitization.gov.in', 'Officer@123', ROLES.MUNICIPAL);

    // Verify locality-level area filtering on MunicipalComplaints:
    // Bangalore officer sees Bangalore authorized localities, NOT Pune (SS-20240825-KL11) or unauthorized Yelahanka, Bangalore (SS-20240826-MN22)
    const listView = renderAppAt('/municipal/complaints');
    expect(await screen.findAllByText('SS-20240823-GH78')).not.toHaveLength(0);
    expect(screen.queryByText('SS-20240825-KL11')).not.toBeInTheDocument();
    expect(screen.queryByText('SS-20240826-MN22')).not.toBeInTheDocument();
    listView.unmount();

    // Verify out-of-area direct detail access is blocked (both different city and unauthorized locality in same city)
    const blockedDetailView = renderAppAt('/municipal/complaints/SS-20240825-KL11');
    expect(await screen.findByText(/Outside Authorized Area/i)).toBeInTheDocument();
    blockedDetailView.unmount();

    const blockedLocalityView = renderAppAt('/municipal/complaints/SS-20240826-MN22');
    expect(await screen.findByText(/Outside Authorized Area/i)).toBeInTheDocument();
    blockedLocalityView.unmount();

    renderAppAt('/municipal/complaints/SS-20240823-GH78');

    expect(await screen.findByRole('heading', { name: /Complaint Inspection & Dispatch/i })).toBeInTheDocument();
    expect(await screen.findByText('SS-20240823-GH78')).toBeInTheDocument();

    // Reject invalid (empty) assignment
    await user.click(screen.getByRole('button', { name: /Assign Task to Employee/i }));
    expect(await screen.findByText(/Please select a sanitation employee to assign/i)).toBeInTheDocument();

    // Assign Kavitha R (E004) — automatically populates vehicle KA-04-TK-5566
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

    await seedAuthSession('officer@smartsanitization.gov.in', 'Officer@123', ROLES.MUNICIPAL);
    const first = renderAppAt('/municipal/complaints/SS-20240822-EF56');

    expect(await screen.findByText(/Cleared roadside debris\./i)).toBeInTheDocument();

    // Reject completion with a reason -> returns to In Progress
    await user.click(screen.getByRole('button', { name: /Reject & Return/i }));
    await user.type(screen.getByLabelText(/Rejection Reason/i), 'Corner rubble still remaining');
    await user.click(screen.getByRole('button', { name: /Confirm Rejection/i }));

    expect(await screen.findByText(/Completion proof rejected/i)).toBeInTheDocument();
    let stored = JSON.parse(localStorage.getItem('smartsanitization_complaints') || '[]');
    expect(stored.find((c) => c.id === 'SS-20240822-EF56').status).toBe('In Progress');
    first.unmount();

    // Re-submit proof & approve to Resolved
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
});
