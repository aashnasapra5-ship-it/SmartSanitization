// ReportGarbage Page

import ComplaintForm from '../components/ComplaintForm';
import CitizenShell from './citizen/CitizenShell';
import { useComplaints } from '../context/ComplaintContext';

function ReportGarbage() {
  const { complaints } = useComplaints();
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <CitizenShell>
      {/* Page Banner */}
      <div style={{
        background: 'linear-gradient(135deg, var(--primary) 0%, #065f46 100%)',
        padding: '28px',
        borderRadius: 'var(--radius)',
        color: 'white',
      }}>
        <div>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#a7f3d0', textTransform: 'uppercase', letterSpacing: '1.2px' }}>
            Citizen Service Portal
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2rem)', fontWeight: 800, margin: '6px 0 8px', color: 'white' }}>
            Report a Garbage Issue
          </h1>
          <p style={{ color: '#e2e8f0', fontSize: '0.95rem', maxWidth: '620px', lineHeight: 1.6 }}>
            Upload a site photograph, select the waste category, and pin the location. Duplicate
            reports for an already active area are automatically prevented.
          </p>
        </div>
      </div>

      {/* Process Stepper */}
      <div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0',
          backgroundColor: 'white',
          borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-sm)',
          overflow: 'hidden',
          border: '1px solid var(--border)',
        }}>
          {[
            { num: '1', label: 'Upload Photo', active: true },
            { num: '2', label: 'Waste Details' },
            { num: '3', label: 'Location' },
            { num: '4', label: 'Submit' },
          ].map((step, i) => (
            <div key={step.num} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '16px 20px',
              borderRight: i < 3 ? '1px solid var(--border)' : 'none',
              backgroundColor: step.active ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
            }}>
              <span style={{
                width: '28px', height: '28px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.8rem', fontWeight: 700,
                backgroundColor: step.active ? 'var(--primary)' : '#e2e8f0',
                color: step.active ? 'white' : '#64748b',
                flexShrink: 0,
              }}>
                {step.num}
              </span>
              <span style={{
                fontSize: '0.85rem', fontWeight: step.active ? 700 : 500,
                color: step.active ? 'var(--dark)' : '#64748b',
              }}>
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Form Area */}
      <div>
        <div className="report-grid">
          {/* Form */}
          <div>
            <ComplaintForm />
          </div>

          {/* Sidebar */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Reporting Tips */}
            <div className="card" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span aria-hidden="true" style={{ fontSize: '1.1rem' }}>💡</span> Reporting Tips
              </h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.85rem', color: 'var(--text-main)' }}>
                <li style={{ display: 'flex', gap: '8px', lineHeight: 1.5 }}>
                  <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>✓</span>
                  Take a clear, well-lit photo showing the full extent of the garbage pile.
                </li>
                <li style={{ display: 'flex', gap: '8px', lineHeight: 1.5 }}>
                  <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>✓</span>
                  Include nearby landmarks so our team can locate the spot quickly.
                </li>
                <li style={{ display: 'flex', gap: '8px', lineHeight: 1.5 }}>
                  <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>✓</span>
                  Mention if the waste includes hazardous materials (chemicals, medical, etc.).
                </li>
                <li style={{ display: 'flex', gap: '8px', lineHeight: 1.5 }}>
                  <span style={{ color: 'var(--primary)', fontWeight: 700, flexShrink: 0 }}>✓</span>
                  Use the map pin for precise GPS coordinates — it helps workers navigate directly.
                </li>
              </ul>
            </div>

            {/* Platform Resolution Summary */}
            <div className="card" style={{ padding: '24px', background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)', border: '1px solid #86efac' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#14532d', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                Verified Cleanups
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#14532d' }}>
                {resolvedCount} Resolved
              </div>
              <p style={{ fontSize: '0.84rem', color: '#166534', marginTop: '4px', fontWeight: 600 }}>
                Out of {complaints.length} active municipal records
              </p>
            </div>

            {/* Helpline */}
            <div className="card" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span aria-hidden="true" style={{ fontSize: '1.1rem' }}>📞</span> Need Help?
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '12px' }}>
                Our civic support helpdesk is available Mon–Sat, 8 AM – 8 PM.
              </p>
              <a
                href="tel:1800000000"
                style={{
                  display: 'block',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--surface-alt)',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  color: 'var(--dark)',
                  textAlign: 'center',
                  textDecoration: 'none',
                }}
              >
                1800-000-000 (Toll Free)
              </a>
            </div>
          </aside>
        </div>
      </div>
    </CitizenShell>
  );
}

export default ReportGarbage;
