import Button from '../Button';

function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search...',
  ariaLabel = 'Search records',
}) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <form className="search-bar-form" onSubmit={handleFormSubmit} role="search">
      <div className="search-bar-input-wrap">
        <input
          type="search"
          className="form-input"
          placeholder={placeholder}
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <Button variant="primary" size="sm" type="submit">
        Search
      </Button>
      {value && onClear && (
        <Button variant="secondary" size="sm" type="button" onClick={onClear}>
          Clear
        </Button>
      )}
    </form>
  );
}

export default SearchBar;
