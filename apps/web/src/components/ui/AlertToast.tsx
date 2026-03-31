import { useEffect, useState, useCallback } from 'react';
import type { ServerMessage, Alert } from '@pigeons-eye/geo-types';
import { useWebSocket } from '../../hooks/useWebSocket';
import styles from './AlertToast.module.css';

interface ToastItem {
  id: string;
  alert: Alert;
  timestamp: number;
}

export function AlertToast() {
  const { onMessage } = useWebSocket();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const handleMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === 'alert') {
      const alert = msg.alert as unknown as Alert;
      setToasts((prev) => [
        ...prev.slice(-4), // Keep max 5
        {
          id: alert.id || `${Date.now()}`,
          alert,
          timestamp: Date.now(),
        },
      ]);
    }
  }, []);

  useEffect(() => {
    return onMessage(handleMessage);
  }, [onMessage, handleMessage]);

  // Auto-dismiss after 8 seconds
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, 8000);
    return () => clearTimeout(timer);
  }, [toasts]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className={styles.container}>
      {toasts.map((t) => (
        <div key={t.id} className={styles.toast}>
          <div className={styles.icon}>⚠</div>
          <div className={styles.content}>
            <div className={styles.title}>{t.alert.message || 'Alert triggered'}</div>
            <div className={styles.detail}>
              {t.alert.layer} · {t.alert.field} {t.alert.operator} {t.alert.threshold} (actual: {t.alert.actualValue})
            </div>
          </div>
          <button className={styles.dismiss} onClick={() => dismiss(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
