"""Connector registry for all data sources."""

from .opensky import OpenSkyConnector
from .usgs_earthquakes import USGSEarthquakeConnector
from .openaq import OpenAQConnector
from .gdacs_disasters import GDACSConnector
from .nasa_firms import NASAFIRMSConnector
from .open_meteo import OpenMeteoConnector
from .who_disease import WHODiseaseConnector

CONNECTORS: dict[str, type] = {
    "opensky": OpenSkyConnector,
    "usgs": USGSEarthquakeConnector,
    "openaq": OpenAQConnector,
    "gdacs": GDACSConnector,
    "nasa_firms": NASAFIRMSConnector,
    "open_meteo": OpenMeteoConnector,
    "who_don": WHODiseaseConnector,
}

__all__ = ["CONNECTORS"]
