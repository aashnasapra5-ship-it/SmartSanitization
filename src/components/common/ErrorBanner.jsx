import Button from '../Button';

function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="notice-banner error" role="alert">
      <div>
        <strong>Error: </strong>
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export default ErrorBanner;
