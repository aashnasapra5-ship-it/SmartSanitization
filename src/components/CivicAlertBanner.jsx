import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectCivicAlert, dismissCivicAlert } from '../store/slices/uiSlice';

function CivicAlertBanner() {
  const dispatch = useAppDispatch();
  const civicAlert = useAppSelector(selectCivicAlert);

  if (!civicAlert || !civicAlert.visible) {
    return null;
  }

  const levelClass =
    civicAlert.level === 'warning'
      ? 'level-warning'
      : civicAlert.level === 'alert'
      ? 'level-alert'
      : '';

  return (
    <aside
      className={`civic-alert-banner ${levelClass}`}
      role="status"
      aria-label="Municipal service announcement"
    >
      <div className="container civic-alert-inner">
        <div className="civic-alert-content">
          <span className="civic-alert-pill">Service Notice</span>
          <span className="civic-alert-text">{civicAlert.message}</span>
        </div>

        <button
          type="button"
          className="civic-alert-dismiss"
          onClick={() => dispatch(dismissCivicAlert())}
          aria-label="Dismiss announcement"
        >
          ✕
        </button>
      </div>
    </aside>
  );
}

export default CivicAlertBanner;
