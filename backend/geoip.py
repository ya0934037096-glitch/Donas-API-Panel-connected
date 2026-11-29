"""Async IP geolocation with in-memory cache.

Uses ip-api.com (free, no key, 45 req/min).
Falls back to ipapi.co (free, 1000/day) if the first fails.
Results are cached by IP for 1 hour to avoid rate limits.
Private/local IPs return empty results instantly.
"""
import asyncio
import ipaddress
import time
from typing import Optional

import httpx

# Cache: ip -> (result_dict, timestamp)
_cache: dict[str, tuple[dict, float]] = {}
_CACHE_TTL = 3600  # 1 hour
_MAX_CACHE = 5000

_client: Optional[httpx.AsyncClient] = None


def _get_client() -> httpx.AsyncClient:
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(timeout=4.0, follow_redirects=True)
    return _client


def _is_private(ip: str) -> bool:
    """Return True for private/reserved/loopback IPs."""
    try:
        addr = ipaddress.ip_address(ip)
        return addr.is_private or addr.is_loopback or addr.is_reserved or addr.is_link_local
    except ValueError:
        return True


def _empty() -> dict:
    return {"country": "", "country_code": "", "city": "", "region": ""}


def _evict_cache():
    """Remove expired entries if cache is too large."""
    if len(_cache) <= _MAX_CACHE:
        return
    cutoff = time.monotonic() - _CACHE_TTL
    stale = [k for k, (_, ts) in _cache.items() if ts < cutoff]
    for k in stale:
        _cache.pop(k, None)


async def _lookup_ip_api(ip: str) -> Optional[dict]:
    """ip-api.com (free, 45/min, no key)."""
    try:
        r = await _get_client().get(
            f"http://ip-api.com/json/{ip}",
            params={"fields": "status,country,countryCode,city,regionName"}
        )
        if r.status_code == 200:
            data = r.json()
            if data.get("status") == "success":
                return {
                    "country": data.get("country", ""),
                    "country_code": (data.get("countryCode") or "").upper(),
                    "city": data.get("city", ""),
                    "region": data.get("regionName", ""),
                }
    except Exception:
        pass
    return None


async def _lookup_ipapi_co(ip: str) -> Optional[dict]:
    """ipapi.co fallback (free, 1000/day)."""
    try:
        r = await _get_client().get(
            f"https://ipapi.co/{ip}/json/",
            headers={"User-Agent": "DonasPanelTracker/1.0"}
        )
        if r.status_code == 200:
            data = r.json()
            if not data.get("error"):
                return {
                    "country": data.get("country_name", ""),
                    "country_code": (data.get("country_code") or "").upper(),
                    "city": data.get("city", ""),
                    "region": data.get("region", ""),
                }
    except Exception:
        pass
    return None


async def geolocate_ip(ip: str) -> dict:
    """Resolve IP to location dict. Returns cached result or queries external APIs.

    Returns: {"country": str, "country_code": str, "city": str, "region": str}
    All values may be empty strings if lookup fails or IP is private.
    """
    if not ip or _is_private(ip):
        return _empty()

    # Check cache
    cached = _cache.get(ip)
    if cached:
        result, ts = cached
        if time.monotonic() - ts < _CACHE_TTL:
            return result

    # Try primary provider
    result = await _lookup_ip_api(ip)

    # Fallback
    if result is None:
        result = await _lookup_ipapi_co(ip)

    if result is None:
        result = _empty()

    # Store in cache
    _cache[ip] = (result, time.monotonic())
    _evict_cache()

    return result
