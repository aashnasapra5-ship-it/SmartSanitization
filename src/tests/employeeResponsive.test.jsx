import { describe, test, expect, vi } from 'vitest';
import { screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAppAt } from './testUtils';
import { loginUser } from '../services/authService';
import { setSimulateNetworkError } from '../services/complaintService';
import { ROLES } from '../data/mockData';

describe('Employee Workflow, API States & Responsive Tests (Tests 6 & 8)', () => {
  test('6. Employee task completion: sees assigned tasks only, starts task, uploads after photo -> Awaiting Verification', async () => {
    const user = userEvent.setup();
    await loginUser({
      email: 'employee@smartsanitization.gov.in',
      password: 'Employee@123',
      expectedRole: ROLES.EMPLOYEE,
    });
    renderAppAt('/employee/tasks');

    expect(await screen.findAllByText('SS-20240822-EF56')).not.toHaveLength(0);
    expect(screen.queryByText('SS-20240821-CD34')).not.toBeInTheDocument();

    const openLinks = screen.getAllByRole('link', { name: /Open Task/i });
    await user.click(openLinks[0]);
    expect(await screen.findByRole('heading', { name: /Field Task Execution/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Start Cleanup Task/i }));
    expect(await screen.findByText(/Task marked as In Progress/i)).toBeInTheDocument();

    const afterInput = document.getElementById('after-cleaning-image');
    const afterFile = new File(['cleaned-site-bytes'], 'after-clean.jpg', { type: 'image/jpeg' });
    await user.upload(afterInput, afterFile);
    expect(await screen.findByText(/after-clean\.jpg/i)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Completion Note/i),
      'Debris cleared and swept clean.'
    );
    await user.click(screen.getByRole('button', { name: /Submit for Municipal Verification/i }));

    expect(
      await screen.findByText(/Completion evidence uploaded and sent to the municipal officer/i)
    ).toBeInTheDocument();

    const saved = JSON.parse(localStorage.getItem('smartsanitization_complaints') || '[]');
    const updated = saved.find((c) => c.id === 'SS-20240822-EF56');
    expect(updated.status).toBe('Awaiting Verification');
    expect(updated.afterImage).toBeTruthy();
  });

  test('8. API error/loading/empty states and responsive UI across mobile and desktop viewports', async () => {
    const user = userEvent.setup();

    setSimulateNetworkError(true);
    const trackView = renderAppAt('/track');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Simulated Network Error/i);

    setSimulateNetworkError(false);
    await user.click(screen.getByRole('button', { name: /^Retry$/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Simulated Network Error/i)).not.toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Complaint Tracking ID/i), 'SS-00000000-NONE');
    await user.click(screen.getByRole('button', { name: /Check Status/i }));
    expect(await screen.findByRole('heading', { name: /No Complaint Found/i })).toBeInTheDocument();
    trackView.unmount();

    await loginUser({
      email: 'citizen@smartsanitization.gov.in',
      password: 'Citizen@123',
      expectedRole: ROLES.CITIZEN,
    });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            lat: '12.9716',
            lon: '77.5946',
            name: 'Cubbon Park',
            display_name: 'Cubbon Park, Bangalore, Karnataka',
            address: { suburb: 'Shivajinagar', city: 'Bangalore' },
          },
        ],
      });

    const mapView = renderAppAt('/citizen/report');
    const mapSearch = await screen.findByLabelText(/Search map location/i);
    fireEvent.change(mapSearch, { target: { value: 'UnknownXYZPlace' } });
    await user.click(screen.getByRole('button', { name: /^Search$/i }));

    expect(
      await screen.findByText(/Unable to reach location search service/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Retry Search/i }));
    expect(await screen.findByText('Cubbon Park')).toBeInTheDocument();
    fetchSpy.mockRestore();
    mapView.unmount();

    localStorage.clear();
    window.innerWidth = 375;
    window.dispatchEvent(new Event('resize'));
    const mobileHome = renderAppAt('/');
    const toggleBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggleBtn);
    expect(screen.getByRole('button', { name: /Close navigation menu/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    expect(within(nav).getByRole('link', { name: /Report Garbage/i })).toBeInTheDocument();
    mobileHome.unmount();

    window.innerWidth = 1440;
    window.dispatchEvent(new Event('resize'));
    const desktopHome = renderAppAt('/');
    expect(
      screen.getByRole('heading', { name: /Report Public Garbage/i })
    ).toBeInTheDocument();
    desktopHome.unmount();
  });

  const VIEWPORTS = [375, 768, 1024, 1440];

  function setViewport(width) {
    window.innerWidth = width;
    window.dispatchEvent(new Event('resize'));
  }

  test.each(VIEWPORTS)(
    'Citizen dashboard, complaint table/mobile cards, and reporting form + map render cleanly at %ipx',
    async (width) => {
      setViewport(width);
      const user = userEvent.setup();
      await loginUser({
        email: 'citizen@smartsanitization.gov.in',
        password: 'Citizen@123',
        expectedRole: ROLES.CITIZEN,
      });

      const dashView = renderAppAt('/citizen/dashboard');
      expect(await screen.findByRole('heading', { name: /Welcome, Aarav Sharma/i })).toBeInTheDocument();
      expect(await screen.findAllByText('SS-20240823-GH78')).not.toHaveLength(0);
      expect(document.querySelector('.dashboard-shell')).toBeInTheDocument();
      expect(document.querySelector('.desktop-only-table')).toBeInTheDocument();
      expect(document.querySelector('.mobile-card-list')).toBeInTheDocument();
      expect(document.querySelector('.toolbar-card')).toBeInTheDocument();

      const sidebarToggle = screen.getByRole('button', { name: /^Menu$/i });
      await user.click(sidebarToggle);
      expect(document.querySelector('.dashboard-nav.open')).toBeInTheDocument();
      dashView.unmount();

      const reportView = renderAppAt('/citizen/report');
      expect(await screen.findByRole('heading', { name: /Report a Garbage Issue/i })).toBeInTheDocument();
      expect(document.querySelector('.complaint-form-card')).toBeInTheDocument();
      expect(document.querySelector('.report-grid')).toBeInTheDocument();
      expect(document.querySelector('.report-map-wrapper')).toBeInTheDocument();
      expect(screen.getByLabelText(/Search map location/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Locate Me/i })).toBeInTheDocument();
      reportView.unmount();
    }
  );

  test.each(VIEWPORTS)(
    'Municipal dashboard, complaints table, and Employee task dashboard render cleanly at %ipx',
    async (width) => {
      setViewport(width);
      await loginUser({
        email: 'officer@smartsanitization.gov.in',
        password: 'Officer@123',
        expectedRole: ROLES.MUNICIPAL,
      });

      const munDashView = renderAppAt('/municipal/dashboard');
      expect(await screen.findByRole('heading', { name: /Municipal Operations Overview/i })).toBeInTheDocument();
      expect(document.querySelectorAll('.stat-card').length).toBe(6);
      munDashView.unmount();

      const munView = renderAppAt('/municipal/complaints');
      expect(await screen.findByRole('heading', { name: /Complaint Management/i })).toBeInTheDocument();
      expect(await screen.findAllByText('SS-20240823-GH78')).not.toHaveLength(0);
      expect(document.querySelector('.desktop-only-table table')).toBeInTheDocument();
      expect(document.querySelector('.mobile-card-list')).toBeInTheDocument();
      expect(screen.getByLabelText(/Search municipal complaints/i)).toBeInTheDocument();
      munView.unmount();

      localStorage.clear();
      await loginUser({
        email: 'employee@smartsanitization.gov.in',
        password: 'Employee@123',
        expectedRole: ROLES.EMPLOYEE,
      });

      const empView = renderAppAt('/employee/dashboard');
      expect(await screen.findByRole('heading', { name: /Sanitation Employee Dashboard/i })).toBeInTheDocument();
      expect(await screen.findByText('SS-20240822-EF56')).toBeInTheDocument();
      expect(document.querySelector('.dashboard-shell')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /View All My Tasks/i })).toBeInTheDocument();
      empView.unmount();
    }
  );
});
