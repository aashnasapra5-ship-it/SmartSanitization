import { Link } from 'react-router-dom';
import { useComplaints } from '../context/ComplaintContext';
import { useAppSelector } from '../store/hooks';
import { selectCurrentUser, selectIsAuthenticated } from '../store/slices/authSlice';
import { ROLES, ROLE_DASHBOARD_PATHS } from '../data/mockData';

const GARBAGE_CATEGORIES = [
  {
    icon: '🏠',
    title: 'Household Waste',
    description: 'Overflowing residential bins, uncollected door-to-door bags, and street corner piles.',
  },
  {
    icon: '🧴',
    title: 'Plastic Waste',
    description: 'Discarded bottles, polythene bags, and packaging litter blocking footpaths or drains.',
  },
  {
    icon: '🧱',
    title: 'Construction Debris',
    description: 'Dumped rubble, broken tiles, cement sacks, and renovation waste obstructing public roads.',
  },
  {
    icon: '🍲',
    title: 'Food & Organic Waste',
    description: 'Spoiled market produce and restaurant food waste causing odor and pest hazards.',
  },
  {
    icon: '🗑️',
    title: 'Mixed Public Dumping',
    description: 'Illegal open dumping of unsorted garbage on vacant plots, parks, and transit stops.',
  },
  {
    icon: '⚠️',
    title: 'Hazardous / Medical Waste',
    description: 'Sharp, chemical, or biomedical waste requiring prioritized municipal containment.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '1',
    title: 'Report Garbage',
    description: 'Upload a site photo, choose the waste category, pin the GPS location, and receive a tracking ID.',
  },
  {
    step: '2',
    title: 'Municipal Review & Dispatch',
    description: 'A municipal officer reviews the report and assigns an available sanitation employee and collection vehicle.',
  },
  {
    step: '3',
    title: 'Field Cleanup & Proof',
    description: 'The assigned worker visits the location, clears the garbage, and uploads an after-cleaning photograph.',
  },
  {
    step: '4',
    title: 'Verification & Closure',
    description: 'The officer inspects the completion photo to verify cleanup before marking the complaint as Resolved.',
  },
];

const PLATFORM_BENEFITS = [
  {
    icon: '📍',
    title: 'Accurate GPS Dispatch',
    description: 'Interactive map pinning and geolocation help collection crews reach exact dumping spots without delay.',
  },
  {
    icon: '📷',
    title: 'Before & After Photo Proof',
    description: 'Every resolved complaint requires visual cleanup evidence reviewed by a municipal officer.',
  },
  {
    icon: '🚛',
    title: 'Coordinated Crew & Vehicle Routing',
    description: 'Officers match open complaints with area sanitation workers and assigned collection trucks.',
  },
  {
    icon: '🔍',
    title: 'End-to-End Status Visibility',
    description: 'Follow every stage from Pending and Assigned through In Progress, Verification, and Resolution.',
  },
];

function Home() {
  const { complaints, isLoading } = useComplaints();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);

  const dashboardPath = user ? ROLE_DASHBOARD_PATHS[user.role] || '/' : '/login';
  const reportPath =
    isAuthenticated && user?.role === ROLES.CITIZEN ? '/citizen/report' : '/login/citizen';

  const totalReports = complaints.length;
  const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
  const activeCount = complaints.filter(
    (c) =>
      c.status === 'Assigned' ||
      c.status === 'In Progress' ||
      c.status === 'Awaiting Verification'
  ).length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const uniqueLocalities = new Set(
    complaints.map((c) => c.location?.trim()).filter(Boolean)
  ).size;
  const resolutionRate =
    totalReports > 0 ? Math.round((resolvedCount / totalReports) * 100) : 0;

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <span className="hero-dot" aria-hidden="true" />
              <span>Municipal Garbage Reporting &amp; Collection Platform</span>
            </div>

            <h1>
              Report Public Garbage.{' '}
              <span className="highlight">Track Verified Cleanup.</span>
            </h1>

            <p className="hero-lead">
              SmartSanitization connects citizens, municipal officers, and sanitation crews in one
              centralized workflow — from photo-backed garbage reporting to vehicle dispatch and
              verified street cleanup.
            </p>

            <div className="hero-actions">
              <Link to={reportPath} className="btn btn-primary btn-lg">
                Report Garbage
              </Link>
              <Link to="/track" className="btn btn-outline-light btn-lg">
                Track Complaint
              </Link>
              {isAuthenticated && user ? (
                <Link to={dashboardPath} className="btn btn-outline-light btn-lg">
                  Go to Dashboard
                </Link>
              ) : (
                <Link to="/register" className="btn btn-outline-light btn-lg">
                  Citizen Register
                </Link>
              )}
            </div>
          </div>

          {/* Live Platform Snapshot Card */}
          <aside className="hero-panel" aria-label="Live sanitation queue summary">
            <div className="hero-panel-header">
              <span className="hero-panel-title">Live Operations Snapshot</span>
              <span className="hero-panel-status">● Active Queue</span>
            </div>

            <div className="hero-stats-grid">
              <div className="hero-stat-box">
                <div className="hero-stat-value">{isLoading ? '—' : totalReports}</div>
                <div className="hero-stat-label">Logged Complaints</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-value">{isLoading ? '—' : pendingCount}</div>
                <div className="hero-stat-label">Pending Review</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-value">{isLoading ? '—' : activeCount}</div>
                <div className="hero-stat-label">Crews Dispatched</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-value">{isLoading ? '—' : resolvedCount}</div>
                <div className="hero-stat-label">Verified Cleaned</div>
              </div>
            </div>

            <div className="hero-panel-footer">
              <span>Covering {uniqueLocalities} active localities</span>
              {isAuthenticated && user ? (
                <Link to={dashboardPath} className="hero-panel-link">
                  Open My Dashboard →
                </Link>
              ) : (
                <Link to="/login" className="hero-panel-link">
                  Sign In to Portal →
                </Link>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* 2. Garbage Reporting Service Categories */}
      <section className="section section-alt" id="categories">
        <div className="container">
          <header className="section-header">
            <span className="section-eyebrow">Service Categories</span>
            <h2>Garbage Issues You Can Report</h2>
            <p>
              Select the waste category that matches the site so municipal officers can dispatch the
              right collection vehicle and crew.
            </p>
          </header>

          <div className="grid-3">
            {GARBAGE_CATEGORIES.map((category) => (
              <Link to={reportPath} key={category.title} className="category-card">
                <span className="category-icon" aria-hidden="true">
                  {category.icon}
                </span>
                <h3>{category.title}</h3>
                <p>{category.description}</p>
                <span className="category-action">Report this issue →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="section section-muted" id="how-it-works">
        <div className="container">
          <header className="section-header">
            <span className="section-eyebrow">4-Stage Workflow</span>
            <h2>How SmartSanitization Works</h2>
            <p>
              A structured accountability loop connecting citizen reports, municipal dispatch, and
              field verification.
            </p>
          </header>

          <div className="grid-4">
            {WORKFLOW_STEPS.map((item) => (
              <article className="step-card" key={item.step}>
                <span className="step-badge" aria-label={`Step ${item.step}`}>
                  {item.step}
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Platform Statistics (Derived from Application Data) */}
      <section className="section section-alt" id="statistics">
        <div className="container">
          <header className="section-header">
            <span className="section-eyebrow">Live Metrics</span>
            <h2>Current Platform Statistics</h2>
            <p>Real-time counts calculated directly from active municipal complaint records.</p>
          </header>

          <div className="grid-4">
            <article className="stat-card">
              <div className="stat-card-value">{isLoading ? '...' : totalReports}</div>
              <div className="stat-card-label">Total Complaints</div>
              <p className="stat-card-hint">Submitted across {uniqueLocalities} localities</p>
            </article>

            <article className="stat-card accent-warning">
              <div className="stat-card-value">{isLoading ? '...' : pendingCount}</div>
              <div className="stat-card-label">Awaiting Assignment</div>
              <p className="stat-card-hint">Queued for municipal review</p>
            </article>

            <article className="stat-card accent-info">
              <div className="stat-card-value">{isLoading ? '...' : activeCount}</div>
              <div className="stat-card-label">Active Cleanups</div>
              <p className="stat-card-hint">Assigned or in field progress</p>
            </article>

            <article className="stat-card accent-emerald">
              <div className="stat-card-value">{isLoading ? '...' : `${resolutionRate}%`}</div>
              <div className="stat-card-label">Resolution Rate</div>
              <p className="stat-card-hint">{resolvedCount} complaints verified resolved</p>
            </article>
          </div>
        </div>
      </section>

      {/* 5. Why SmartSanitization */}
      <section className="section" id="why-smartsanitization">
        <div className="container">
          <header className="section-header">
            <span className="section-eyebrow">Built for Civic Accountability</span>
            <h2>Why SmartSanitization</h2>
            <p>
              Designed to replace unverified complaint boxes with transparent, trackable garbage
              collection operations.
            </p>
          </header>

          <div className="grid-2">
            {PLATFORM_BENEFITS.map((item) => (
              <article className="feature-card" key={item.title}>
                <span className="feature-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Action Callout */}
      <section className="section section-dark">
        <div className="container cta-band">
          <div>
            <h2>Spot Uncollected Garbage in Your Neighborhood?</h2>
            <p>
              Submit a complaint with a photo and GPS pin in under a minute, or check the live
              status of an existing report.
            </p>
          </div>
          <div className="cta-band-actions">
            <Link to={reportPath} className="btn btn-emerald btn-lg">
              Report Garbage Now
            </Link>
            {isAuthenticated && user ? (
              <Link to={dashboardPath} className="btn btn-outline-light btn-lg">
                Open Dashboard
              </Link>
            ) : (
              <Link to="/login/municipal" className="btn btn-outline-light btn-lg">
                Municipal &amp; Staff Login
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
