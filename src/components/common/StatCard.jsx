function StatCard({ label, value, hint, accent = '' }) {
  return (
    <article className={`stat-card ${accent}`}>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
      {hint && <p className="stat-card-hint">{hint}</p>}
    </article>
  );
}

export default StatCard;
