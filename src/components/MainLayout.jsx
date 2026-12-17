// MainLayout Component

import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import CivicAlertBanner from './CivicAlertBanner';
import ToastNotification from './common/ToastNotification';

function MainLayout() {
  return (
    <div className="app-shell" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Civic Broadcast Alert Banner */}
      <CivicAlertBanner />

      {/* Persistent Navigation Header */}
      <Navbar />

      {/* Main Routed Page Content */}
      <main id="main-content" className="app-main" style={{ flex: 1 }}>
        <Outlet />
      </main>

      {/* Global Toast Feedback */}
      <ToastNotification />

      {/* Persistent Footer */}
      <Footer />
    </div>
  );
}

export default MainLayout;
