import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <h3>SmartSanitization</h3>
            <p>
              Centralized municipal garbage reporting, field crew dispatch, and verified waste
              collection tracking built for cleaner, more accountable neighborhoods.
            </p>
          </div>

          <div>
            <h4>Citizen Services</h4>
            <ul>
              <li>
                <Link to="/citizen/report">Report Garbage Issue</Link>
              </li>
              <li>
                <Link to="/track">Track Complaint Status</Link>
              </li>
              <li>
                <Link to="/register">Citizen Registration</Link>
              </li>
              <li>
                <Link to="/login/citizen">Citizen Login</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Staff &amp; Operations</h4>
            <ul>
              <li>
                <Link to="/login/municipal">Municipal Officer Login</Link>
              </li>
              <li>
                <Link to="/login/employee">Sanitation Employee Login</Link>
              </li>
              <li>
                <Link to="/#categories">Waste Categories</Link>
              </li>
              <li>
                <Link to="/#how-it-works">Collection Workflow</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Sanitation Helpdesk</h4>
            <ul>
              <li className="footer-meta-item">
                <span aria-hidden="true">📞</span>
                <a href="tel:1800000000">1800-000-000 (Toll Free)</a>
              </li>
              <li className="footer-meta-item">
                <span aria-hidden="true">📧</span>
                <a href="mailto:support@smartsanitization.gov.in">
                  support@smartsanitization.gov.in
                </a>
              </li>
              <li className="footer-meta-item">
                <span aria-hidden="true">🕘</span>
                <span>Mon – Sat, 8:00 AM – 8:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} SmartSanitization. Municipal Garbage Reporting &amp; Collection System.</p>
          <p>Dedicated to transparent public waste management.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
