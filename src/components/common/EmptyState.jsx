function EmptyState({ title = 'No records found', message = '', action = null }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '44px 24px' }}>
      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--dark)', marginBottom: '6px' }}>
        {title}
      </h3>
      {message && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', maxWidth: '440px', margin: '0 auto 16px' }}>
          {message}
        </p>
      )}
      {action}
    </div>
  );
}

export default EmptyState;
