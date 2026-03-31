import { useMapStore } from '../../stores/map-store';
import { SearchBar } from '../ui/SearchBar';
import { TimeSlider } from '../ui/TimeSlider';
import styles from './Topbar.module.css';

export function Topbar() {
  const timeRange = useMapStore((s) => s.timeRange);

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <svg width="20" height="20" viewBox="0 0 32 32">
            <circle cx="16" cy="16" r="14" fill="none" stroke="var(--accent-primary)" strokeWidth="2" />
            <circle cx="16" cy="16" r="6" fill="none" stroke="var(--accent-primary)" strokeWidth="1.5" />
            <circle cx="16" cy="16" r="2" fill="var(--accent-primary)" />
          </svg>
          <span className={styles.title}>Pigeon's Eye</span>
        </div>
      </div>

      <div className={styles.center}>
        <SearchBar />
      </div>

      <div className={styles.right}>
        <TimeSlider />
        <div className={styles.liveIndicator}>
          {timeRange.isLive && (
            <>
              <span className={styles.liveDot} />
              <span className={styles.liveText}>LIVE</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
