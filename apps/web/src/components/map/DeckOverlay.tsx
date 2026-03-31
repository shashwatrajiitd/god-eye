import { useEffect, useState, useCallback, useRef } from 'react';
import { MapboxOverlay } from '@deck.gl/mapbox';
import type { Layer } from '@deck.gl/core';
import { useAtomValue } from 'jotai';
import type { LayerPlugin as LayerPluginType } from '@pigeons-eye/geo-types';
import { useMapStore } from '../../stores/map-store';
import { LayerRegistry } from '../../layers/registry';
import { getLayerAtom } from '../../stores/layer-atoms';

interface ActiveLayerRendererProps {
  layerId: string;
  plugin: LayerPluginType;
  onLayer: (layerId: string, deckLayer: Layer | null) => void;
}

function ActiveLayerRenderer({ layerId, plugin, onLayer }: ActiveLayerRendererProps) {
  const data = useAtomValue(getLayerAtom(layerId));
  const layerOptions = useMapStore((s) => s.layerOptions.get(layerId));
  const zoom = useMapStore((s) => s.viewport.zoom);
  const opacity = layerOptions?.opacity ?? 1;

  useEffect(() => {
    if (data.features.length > 0) {
      const deckLayer = plugin.buildDeckLayer(data, { opacity, visible: true, zoom }) as Layer;
      onLayer(layerId, deckLayer);
    } else {
      onLayer(layerId, null);
    }
  }, [data, opacity, zoom, layerId, plugin, onLayer]);

  return null;
}

interface DeckOverlayProps {
  deckOverlay: MapboxOverlay | null;
}

export function DeckOverlay({ deckOverlay }: DeckOverlayProps) {
  const activeLayers = useMapStore((s) => s.activeLayers);
  const [plugins, setPlugins] = useState<Map<string, LayerPluginType>>(new Map());
  const deckLayersRef = useRef<Map<string, Layer>>(new Map());

  // Load plugins for active layers
  useEffect(() => {
    const loadPlugins = async () => {
      const toLoad = Array.from(activeLayers).filter((id) => !plugins.has(id) && LayerRegistry.has(id));
      if (toLoad.length === 0) return;

      const newPlugins = new Map(plugins);
      for (const id of toLoad) {
        const plugin = await LayerRegistry.get(id);
        if (plugin) newPlugins.set(id, plugin);
      }
      setPlugins(newPlugins);
    };
    loadPlugins();
  }, [activeLayers, plugins]);

  const handleLayer = useCallback(
    (layerId: string, deckLayer: Layer | null) => {
      if (deckLayer) {
        deckLayersRef.current.set(layerId, deckLayer);
      } else {
        deckLayersRef.current.delete(layerId);
      }

      if (deckOverlay) {
        deckOverlay.setProps({
          layers: Array.from(deckLayersRef.current.values()),
        });
      }
    },
    [deckOverlay],
  );

  // Clean up layers that are no longer active
  useEffect(() => {
    const toRemove = Array.from(deckLayersRef.current.keys()).filter((id) => !activeLayers.has(id));
    if (toRemove.length > 0) {
      for (const id of toRemove) {
        deckLayersRef.current.delete(id);
      }
      if (deckOverlay) {
        deckOverlay.setProps({
          layers: Array.from(deckLayersRef.current.values()),
        });
      }
    }
  }, [activeLayers, deckOverlay]);

  return (
    <>
      {Array.from(activeLayers).map((layerId) => {
        const plugin = plugins.get(layerId);
        if (!plugin) return null;
        return (
          <ActiveLayerRenderer
            key={layerId}
            layerId={layerId}
            plugin={plugin}
            onLayer={handleLayer}
          />
        );
      })}
    </>
  );
}
