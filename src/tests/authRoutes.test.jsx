import { describe, test, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAppAt } from './testUtils';
import { loginUser, registerCitizen } from '../services/authService';
import { ROLES } from '../data/mockData';

describe('Authentication & Route Protection Tests (Tests 1 & 2)', () => {
  test('1. Login and registration validation: empty fields, invalid email, bad credentials, demo login & registration', async () => {
    const user = userEvent.setup();
    renderAppAt('/login');

    const submitBtn = await screen.findByRole('button', { name: /Sign In as Citizen/i });
    await user.click(submitBtn);
    expect(await screen.findByText(/Email address is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email Address/i), 'not-an-email');
    await user.type(screen.getByLabelText(/Password/i), 'secret12');
    await user.click(screen.getByRole('button', { name: /Sign In as Citizen/i }));
    expect(await screen.findByText(/Please enter a valid email address/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Email Address/i));
    await user.type(screen.getByLabelText(/Email Address/i), 'citizen@smartsanitization.gov.in');
    await user.clear(screen.getByLabelText(/Password/i));
    await user.type(screen.getByLabelText(/Password/i), 'WrongPass99');
    await user.click(screen.getByRole('button', { name: /Sign In as Citizen/i }));
    expect(await screen.findByText(/Invalid email or password/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Use Demo Credentials/i }));
    await user.click(screen.getByRole('button', { name: /Sign In as Citizen/i }));
    expect(await screen.findByRole('heading', { name: /Welcome, Aarav Sharma/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Logout/i }));
    expect(await screen.findByRole('heading', { name: /Sign In to SmartSanitization/i })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Create a Citizen Account/i }));
    expect(await screen.findByRole('heading', { name: /Citizen Registration/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Register Citizen Account/i }));
    expect(await screen.findByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();

    const session = await registerCitizen({
      fullName: 'Rohan Verma',
      email: 'rohan.verma@example.com',
      phone: '9876543211',
      password: 'Password@1',
      confirmPassword: 'Password@1',
      address: '22 Park Street, Indiranagar, Bangalore',
    });
    expect(session.user.role).toBe(ROLES.CITIZEN);
    expect(session.user.email).toBe('rohan.verma@example.com');
  });

  test('2. Protected routes and role access: redirects unauthenticated users and isolates roles', async () => {
    const first = renderAppAt('/citizen/dashboard');
    expect(await screen.findByRole('heading', { name: /Sign In to SmartSanitization/i })).toBeInTheDocument();
    first.unmount();

    await loginUser({
      email: 'citizen@smartsanitization.gov.in',
      password: 'Citizen@123',
      expectedRole: ROLES.CITIZEN,
    });
    const second = renderAppAt('/municipal/dashboard');
    expect(await screen.findByRole('heading', { name: /Welcome, Aarav Sharma/i })).toBeInTheDocument();
    second.unmount();

    const third = renderAppAt('/employee/dashboard');
    expect(await screen.findByRole('heading', { name: /Welcome, Aarav Sharma/i })).toBeInTheDocument();
    third.unmount();

    localStorage.clear();
    await loginUser({
      email: 'officer@smartsanitization.gov.in',
      password: 'Officer@123',
      expectedRole: ROLES.MUNICIPAL,
    });
    const fourth = renderAppAt('/employee/dashboard');
    expect(await screen.findByRole('heading', { name: /Municipal Operations Overview/i })).toBeInTheDocument();
    fourth.unmount();

    localStorage.clear();
    await loginUser({
      email: 'employee@smartsanitization.gov.in',
      password: 'Employee@123',
      expectedRole: ROLES.EMPLOYEE,
    });
    const fifth = renderAppAt('/municipal/dashboard');
    expect(await screen.findByRole('heading', { name: /Sanitation Employee Dashboard/i })).toBeInTheDocument();
    fifth.unmount();
  });
});
