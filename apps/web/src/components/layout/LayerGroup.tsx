import { useState } from 'react';
import { LAYER_CATEGORY_COLORS, LAYER_CATEGORY_LABELS, type LayerCatalogEntry } from '@pigeons-eye/geo-types';
import { useMapStore } from '../../stores/map-store';
import styles from './LayerGroup.module.css';

interface LayerGroupProps {
  category: string;
  layers: LayerCatalogEntry[];
}

export function LayerGroup({ category, layers }: LayerGroupProps) {
  const [expanded, setExpanded] = useState(true);
  const activeLayers = useMapStore((s) => s.activeLayers);
  const toggleLayer = useMapStore((s) => s.toggleLayer);
  const layerOptions = useMapStore((s) => s.layerOptions);
  const setLayerOpacity = useMapStore((s) => s.setLayerOpacity);

  const color = LAYER_CATEGORY_COLORS[category as keyof typeof LAYER_CATEGORY_COLORS] ?? '#7a8899';
  const label = LAYER_CATEGORY_LABELS[category as keyof typeof LAYER_CATEGORY_LABELS] ?? category;

  const activeCount = layers.filter((l) => activeLayers.has(l.id)).length;

  return (
    <div className={styles.group}>
      <button className={styles.header} onClick={() => setExpanded(!expanded)}>
        <div className={styles.headerLeft}>
          <span className={styles.dot} style={{ backgroundColor: color }} />
          <span className={styles.label}>{label}</span>
          {activeCount > 0 && <span className={styles.badge}>{activeCount}</span>}
        </div>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="2"
          className={`${styles.chevron} ${expanded ? styles.chevronOpen : ''}`}
        >
          <polyline points="6,9 12,15 18,9" />
        </svg>
      </button>

      {expanded && (
        <div className={styles.layers}>
          {layers.map((layer) => {
            const active = activeLayers.has(layer.id);
            const opacity = layerOptions.get(layer.id)?.opacity ?? 1;
            return (
              <div key={layer.id} className={`${styles.layerRow} ${active ? styles.active : ''}`}>
                <button className={styles.toggle} onClick={() => toggleLayer(layer.id)}>
                  <div className={`${styles.checkbox} ${active ? styles.checked : ''}`} style={active ? { backgroundColor: color, borderColor: color } : {}}>
                    {active && (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3">
                        <polyline points="20,6 9,17 4,12" />
                      </svg>
                    )}
                  </div>
                  <div className={styles.layerInfo}>
                    <span className={styles.layerName}>{layer.label}</span>
                    {layer.updateFrequency && (
                      <span className={styles.freq}>{layer.updateFrequency}</span>
                    )}
                  </div>
                </button>
                {active && (
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={opacity}
                    onChange={(e) => setLayerOpacity(layer.id, Number(e.target.value))}
                    className={styles.opacitySlider}
                    title={`Opacity: ${Math.round(opacity * 100)}%`}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
