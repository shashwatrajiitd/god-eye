import { useState, useCallback } from 'react';
import { useMapStore } from '../../stores/map-store';
import styles from './TimeSlider.module.css';

export function TimeSlider() {
  const timeRange = useMapStore((s) => s.timeRange);
  const setTimeRange = useMapStore((s) => s.setTimeRange);
  const [expanded, setExpanded] = useState(false);

  const handleLiveToggle = useCallback(() => {
    if (timeRange.isLive) {
      // Switch to historical mode: last 1 hour
      const now = Date.now();
      setTimeRange({ start: now - 3600_000, end: now, isLive: false });
    } else {
      setTimeRange({ start: Date.now() - 3600_000, end: Date.now(), isLive: true });
    }
  }, [timeRange.isLive, setTimeRange]);

  const handleSliderChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const pct = parseInt(e.target.value) / 100;
      const duration = timeRange.end - timeRange.start;
      const newEnd = timeRange.start + duration * pct;
      setTimeRange({ ...timeRange, end: newEnd, isLive: false });
    },
    [timeRange, setTimeRange]
  );

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!expanded) {
    return (
      <div className={styles.collapsed} onClick={() => setExpanded(true)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <span className={styles.label}>
          {timeRange.isLive ? 'LIVE' : formatTime(timeRange.end)}
        </span>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>Time Control</span>
        <button className={styles.closeBtn} onClick={() => setExpanded(false)}>
          ×
        </button>
      </div>
      <div className={styles.controls}>
        <span className={styles.time}>{formatTime(timeRange.start)}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={timeRange.isLive ? 100 : Math.round(((timeRange.end - timeRange.start) / (Date.now() - timeRange.start)) * 100)}
          onChange={handleSliderChange}
          className={styles.slider}
          disabled={timeRange.isLive}
        />
        <span className={styles.time}>{formatTime(timeRange.end)}</span>
      </div>
      <button
        className={`${styles.liveBtn} ${timeRange.isLive ? styles.liveBtnActive : ''}`}
        onClick={handleLiveToggle}
      >
        {timeRange.isLive ? '● LIVE' : '○ Go Live'}
      </button>
    </div>
  );
}
