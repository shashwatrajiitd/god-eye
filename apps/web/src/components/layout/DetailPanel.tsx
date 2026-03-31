import { useMapStore } from '../../stores/map-store';
import styles from './DetailPanel.module.css';

export function DetailPanel() {
  const open = useMapStore((s) => s.detailPanelOpen);
  const entity = useMapStore((s) => s.selectedEntity);
  const layerId = useMapStore((s) => s.selectedLayerId);
  const close = useMapStore((s) => s.closeDetailPanel);

  if (!open || !entity) return null;

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.layerBadge}>{layerId}</span>
        <button className={styles.closeBtn} onClick={close}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className={styles.content}>
        <table className={styles.propsTable}>
          <tbody>
            {Object.entries(entity.properties)
              .filter(([key]) => !key.startsWith('_'))
              .map(([key, value]) => (
                <tr key={key}>
                  <td className={styles.propKey}>{key}</td>
                  <td className={styles.propValue}>{String(value)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </aside>
  );
}
