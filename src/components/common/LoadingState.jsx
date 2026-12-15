function LoadingState({ message = 'Loading records...' }) {
  return (
    <div className="card" role="status" aria-live="polite" style={{ textAlign: 'center', padding: '40px 24px' }}>
      <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{message}</p>
    </div>
  );
}

export default LoadingState;
