-- Seed Phase 1 layer definitions
INSERT INTO layer_registry (id, label, category, source, description, update_frequency) VALUES
  ('flights',           'Flights',              'aviation',     'OpenSky Network',      'Live aircraft positions worldwide',            '10s'),
  ('ais',               'Maritime Vessels',     'maritime',     'AISHub',               'AIS vessel tracking data',                     '5s'),
  ('transit',           'Public Transit',       'mobility',     'GTFS-RT',              'Real-time public transit vehicles',             '30s'),
  ('weather_radar',     'Weather Radar',        'weather',      'NOAA MRMS',            'Live weather radar mosaic',                     '2min'),
  ('weather_forecast',  'Weather Forecast',     'weather',      'Open-Meteo',           'Temperature, wind, precipitation forecasts',    '15min'),
  ('aqi',               'Air Quality',          'environment',  'OpenAQ',               'Air quality index from sensor stations',        '15min'),
  ('fires',             'Active Fires',         'environment',  'NASA FIRMS',           'Active fire detections globally',               '1h'),
  ('satellite_imagery', 'Satellite Imagery',    'environment',  'Copernicus Sentinel-2','Multispectral satellite imagery',              '5 days'),
  ('night_lights',      'Night-time Lights',    'environment',  'VIIRS',                'Night-time radiance data',                      'daily'),
  ('land_use',          'Land Use',             'environment',  'ESA WorldCover',       '10m land cover classification',                 'annual'),
  ('elevation',         'Elevation / DEM',      'base',         'SRTM',                 'Digital elevation model terrain',                'static'),
  ('earthquakes',       'Earthquakes',          'risk',         'USGS',                 'Real-time earthquake events worldwide',         'real-time'),
  ('disasters',         'Disasters',            'risk',         'GDACS / ReliefWeb',    'Active disaster alerts and events',              'real-time'),
  ('disease_outbreaks', 'Disease Outbreaks',    'risk',         'WHO / ProMED',         'Disease outbreak alerts',                       'daily'),
  ('population',        'Population Density',   'socio',        'WorldPop / GHSL',      'Gridded population density',                    'annual'),
  ('admin_boundaries',  'Admin Boundaries',     'base',         'Natural Earth / GADM', 'Country and region boundaries',                 'quarterly')
ON CONFLICT (id) DO NOTHING;
