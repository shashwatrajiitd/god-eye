import { useState, useCallback, useRef, useEffect } from 'react';
import { useMapStore } from '../../stores/map-store';
import styles from './SearchBar.module.css';

interface SearchResult {
  label: string;
  lon: number;
  lat: number;
  type: 'location' | 'entity';
}

export function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const setViewport = useMapStore((s) => s.setViewport);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }

    // Use Nominatim for geocoding (free, no API key)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`,
        { headers: { 'User-Agent': 'PigeonsEye/1.0' } }
      );
      const data = await res.json();
      setResults(
        data.map((d: any) => ({
          label: d.display_name,
          lon: parseFloat(d.lon),
          lat: parseFloat(d.lat),
          type: 'location' as const,
        }))
      );
      setIsOpen(true);
    } catch {
      setResults([]);
    }
  }, []);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setQuery(val);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => search(val), 300);
    },
    [search]
  );

  const handleSelect = useCallback(
    (result: SearchResult) => {
      setViewport({
        latitude: result.lat,
        longitude: result.lon,
        zoom: 12,
        bearing: 0,
        pitch: 0,
      });
      setQuery(result.label.split(',')[0]);
      setIsOpen(false);
    },
    [setViewport]
  );

  useEffect(() => {
    const handleClickOutside = () => setIsOpen(false);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className={styles.container} onClick={(e) => e.stopPropagation()}>
      <div className={styles.searchBar}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          placeholder="Search locations, entities..."
          className={styles.searchInput}
          value={query}
          onChange={handleInput}
          onFocus={() => results.length > 0 && setIsOpen(true)}
        />
      </div>
      {isOpen && results.length > 0 && (
        <div className={styles.dropdown}>
          {results.map((r, i) => (
            <button key={i} className={styles.result} onClick={() => handleSelect(r)}>
              <span className={styles.resultIcon}>
                {r.type === 'location' ? '📍' : '🔷'}
              </span>
              <span className={styles.resultLabel}>{r.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
