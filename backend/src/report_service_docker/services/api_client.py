import requests
from typing import Any, Dict, List, Optional
from datetime import date
import logging

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(message)s")


class SalonAPIClient:
    """Handles API communication with the salon backend."""

    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")

    def get_salon(self, salon_id: str) -> Dict[str, Any]:
        url = f"{self.base_url}/api/salon/{salon_id}"
        return self._get_json(url)

    def get_staff_members(self, salon_id: str) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/api/staffmember/{salon_id}"
        return self._get_json(url)

    def get_services(self, salon_id: str) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/api/service/{salon_id}"
        response = self._get_json(url)
        return response.get("services", [])

    def get_appointments(self, salon_id: str, report_date: date) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/api/appointment/{salon_id}?date={report_date.isoformat()}"
        response = self._get_json(url)
        return response.get("appointments", [])

    def _get_json(self, url: str) -> Any:
        logger.info(f"Fetching: {url}")
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        return response.json()
