function Pagination({
  currentPage,
  totalItems,
  pageSize = 6,
  onPageChange,
  itemLabel = 'records',
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(totalItems, safePage * pageSize);

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <nav className="pagination-bar" aria-label="Pagination">
      <span className="pagination-summary">
        Showing {startIndex}–{endIndex} of {totalItems} {itemLabel}
      </span>

      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
        >
          Previous
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            className={`pagination-btn ${page === safePage ? 'active' : ''}`}
            onClick={() => onPageChange(page)}
            aria-current={page === safePage ? 'page' : undefined}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          className="pagination-btn"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
