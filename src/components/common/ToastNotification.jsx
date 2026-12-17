import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectActionMessage, clearActionMessage } from '../../store/slices/complaintsSlice';

function ToastNotification() {
  const dispatch = useAppDispatch();
  const actionMessage = useAppSelector(selectActionMessage);

  useEffect(() => {
    if (!actionMessage) return;
    const timer = setTimeout(() => {
      dispatch(clearActionMessage());
    }, 4500);
    return () => clearTimeout(timer);
  }, [actionMessage, dispatch]);

  if (!actionMessage) return null;

  return (
    <div className="toast-region" role="status" aria-live="polite">
      <div className={`toast-card ${actionMessage.type || 'info'}`}>
        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{actionMessage.text}</span>
        <button
          type="button"
          className="toast-close"
          onClick={() => dispatch(clearActionMessage())}
          aria-label="Dismiss notification"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export default ToastNotification;
