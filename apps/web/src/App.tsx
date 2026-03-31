import { Topbar } from './components/layout/Topbar';
import { SidePanel } from './components/layout/SidePanel';
import { DetailPanel } from './components/layout/DetailPanel';
import { MapView } from './components/map/MapView';
import { AlertToast } from './components/ui/AlertToast';
import styles from './App.module.css';

export function App() {
  return (
    <div className={styles.app}>
      <Topbar />
      <div className={styles.main}>
        <SidePanel />
        <div className={styles.mapContainer}>
          <MapView />
        </div>
        <DetailPanel />
      </div>
      <AlertToast />
    </div>
  );
}
