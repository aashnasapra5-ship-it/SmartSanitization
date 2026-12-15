import { describe, test, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAppAt } from './testUtils';
import { loginUser } from '../services/authService';
import { ROLES } from '../data/mockData';

describe('Citizen Reporting & Privacy Tests (Tests 3 & 4)', () => {
  test('3. Citizen complaint submission: validates fields, generates unique ID, and persists to localStorage', async () => {
    const user = userEvent.setup();
    await loginUser({
      email: 'citizen@smartsanitization.gov.in',
      password: 'Citizen@123',
      expectedRole: ROLES.CITIZEN,
    });
    renderAppAt('/citizen/report');

    expect(await screen.findByRole('heading', { name: /Report a Garbage Issue/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Submit Garbage Report/i }));
    expect(await screen.findByText(/Please upload a photo of the garbage site/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select a garbage category/i)).toBeInTheDocument();
    expect(screen.getByText(/Please describe the garbage problem/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter the neighborhood or locality/i)).toBeInTheDocument();

    const fileInput = document.getElementById('garbage-image');
    const mockFile = new File(['garbage-photo-bytes'], 'site.png', { type: 'image/png' });
    await user.upload(fileInput, mockFile);
    expect(await screen.findByText(/site\.png/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Garbage Category/i), 'Household Waste');
    await user.type(
      screen.getByLabelText(/Problem Description/i),
      'Overflowing residential garbage bags piled near the Whitefield bus stop.'
    );
    await user.type(screen.getByLabelText(/Area \/ Locality/i), 'Whitefield');
    await user.type(screen.getByLabelText(/^City/i), 'Bangalore');

    await user.click(screen.getByRole('button', { name: /Submit Garbage Report/i }));

    expect(await screen.findByText(/Report Submitted Successfully/i)).toBeInTheDocument();
    const idNode = screen.getByText(/^SS-\d{8}-[A-Z0-9]{4}$/);
    const generatedId = idNode.textContent;
    expect(generatedId).toMatch(/^SS-\d{8}-[A-Z0-9]{4}$/);

    const saved = JSON.parse(localStorage.getItem('smartsanitization_complaints') || '[]');
    const persisted = saved.find((c) => c.id === generatedId);
    expect(persisted).toBeDefined();
    expect(persisted.location).toBe('Whitefield');
    expect(persisted.citizenId).toBe('CIT-101');
  });

  test('4. Citizen complaint filtering: shows only own complaints and hides other citizens records', async () => {
    const user = userEvent.setup();
    await loginUser({
      email: 'citizen@smartsanitization.gov.in',
      password: 'Citizen@123',
      expectedRole: ROLES.CITIZEN,
    });
    renderAppAt('/citizen/complaints');

    expect(await screen.findAllByText('SS-20240823-GH78')).not.toHaveLength(0);
    expect(screen.getAllByText('SS-20240822-EF56').length).toBeGreaterThan(0);

    expect(screen.queryByText('SS-20240821-CD34')).not.toBeInTheDocument();
    expect(screen.queryByText('SS-20240824-IJ90')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pending' }));
    expect(screen.getAllByText('SS-20240823-GH78').length).toBeGreaterThan(0);
    expect(screen.queryByText('SS-20240822-EF56')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    const searchInput = screen.getByLabelText(/Search my complaints/i);
    await user.type(searchInput, 'Koramangala');
    await user.click(screen.getByRole('button', { name: /^Search$/i }));
    expect(screen.getAllByText('SS-20240820-AB12').length).toBeGreaterThan(0);
    expect(screen.queryByText('SS-20240823-GH78')).not.toBeInTheDocument();
  });
});
