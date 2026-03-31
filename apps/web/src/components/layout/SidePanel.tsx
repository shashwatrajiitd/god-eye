import { useMemo } from 'react';
import { LayerCategory, LAYER_CATEGORY_LABELS } from '@pigeons-eye/geo-types';
import { useMapStore } from '../../stores/map-store';
import { getLayersByCategory } from '../../layers/layer-catalog';
import { LayerGroup } from './LayerGroup';
import styles from './SidePanel.module.css';

const CATEGORY_ORDER: string[] = [
  LayerCategory.Aviation,
  LayerCategory.Maritime,
  LayerCategory.Mobility,
  LayerCategory.Weather,
  LayerCategory.Environment,
  LayerCategory.Risk,
  LayerCategory.Socio,
  LayerCategory.Base,
];

export function SidePanel() {
  const collapsed = useMapStore((s) => s.sidePanelCollapsed);
  const toggleSidePanel = useMapStore((s) => s.toggleSidePanel);
  const activeLayers = useMapStore((s) => s.activeLayers);

  const grouped = useMemo(() => getLayersByCategory(), []);

  return (
    <aside className={`${styles.panel} ${collapsed ? styles.collapsed : ''}`}>
      <div className={styles.header}>
        {!collapsed && (
          <div className={styles.headerContent}>
            <h2 className={styles.title}>Layers</h2>
            {activeLayers.size > 0 && (
              <span className={styles.activeCount}>{activeLayers.size} active</span>
            )}
          </div>
        )}
        <button className={styles.collapseBtn} onClick={toggleSidePanel} title={collapsed ? 'Expand' : 'Collapse'}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
            {collapsed ? (
              <polyline points="9,18 15,12 9,6" />
            ) : (
              <polyline points="15,18 9,12 15,6" />
            )}
          </svg>
        </button>
      </div>

      {!collapsed && (
        <div className={styles.content}>
          {CATEGORY_ORDER.map((cat) => {
            const layers = grouped.get(cat);
            if (!layers) return null;
            return <LayerGroup key={cat} category={cat} layers={layers} />;
          })}
        </div>
      )}
    </aside>
  );
}
