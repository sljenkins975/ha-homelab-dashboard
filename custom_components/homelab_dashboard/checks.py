"""Local connection diagnostics. Return counts and short status codes only."""

import asyncio
from collections.abc import Mapping
import time

from homeassistant.helpers.entity import entity_sources
from homeassistant.util import dt as dt_util

BUSY = "homelab_dashboard_checks"


def _hub_info(entry):
    hub = getattr(entry, "runtime_data", None)
    systems = getattr(hub, "data", None)
    result = {"poll_ok": getattr(hub, "last_update_success", None)}
    if not isinstance(systems, Mapping):
        return result
    up = fresh = 0
    now = dt_util.utcnow()
    for row in systems.values():
        if not isinstance(row, Mapping) or str(row.get("status", "")).lower() != "up":
            continue
        up += 1
        raw = row.get("stats_created")
        if isinstance(raw, str) and row.get("stats"):
            try:
                stamp = dt_util.parse_datetime(raw)
                if stamp and stamp.tzinfo and 0 <= (now - stamp).total_seconds() <= 300:
                    fresh += 1
            except (TypeError, ValueError, OverflowError):
                pass
    return {**result, "systems": len(systems), "up": up, "fresh": fresh}


def _metric_info(entry):
    target = str(entry.data.get("metrics_url") or "").strip().rstrip("/")
    expected = str(entry.data.get("url") or "").strip().rstrip("/")
    if not target:
        setting = "empty"
    elif target.lower().endswith("/metrics"):
        setting = "path"
    elif target == expected and target.startswith(("http://", "https://")):
        setting = "same"
    else:
        setting = "other"
    runtime = getattr(entry, "runtime_data", None)
    overview = getattr(getattr(runtime, "data", None), "overview", None)
    provider = getattr(overview, "metrics_provider", None)
    return {
        "address": setting,
        "tls": entry.data.get("verify_ssl", True) is True,
        "prometheus": str(provider).lower() == "prometheus" if provider else None,
    }


def describe_checks(hass, sources, entries):
    current = entity_sources(hass)
    for domain in ("beszel", "traefik"):
        src = sources[domain]
        loaded = [
            e
            for e in entries.values()
            if e.domain == domain and e.state.value == "loaded"
        ]
        if len(loaded) != 1:
            continue
        entry = loaded[0]
        rows = [row for row in src["entities"] if row["entry"] == entry.entry_id]
        info = _hub_info(entry) if domain == "beszel" else _metric_info(entry)
        info["active"] = sum(
            current.get(row["id"], {}).get("domain") == domain for row in rows
        )
        info["polling_off"] = bool(entry.pref_disable_polling)
        src["check"] = info


async def _probe_proxy(hass, entry):
    info = _metric_info(entry)
    if (
        info["address"] != "same"
        or not info["tls"]
        or (
            str(entry.data.get("metrics_url")).startswith("http://")
            and entry.data.get("username")
        )
    ):
        return {"result": "settings"}
    client = getattr(getattr(entry, "runtime_data", None), "client", None)
    if not callable(getattr(client, "get_metrics", None)):
        return {"result": "unsupported"}
    # The existing integration handles the credentials for its own configured address.
    # Only the existing integration can select a destination.
    try:
        async with asyncio.timeout(14):
            data = await client.get_metrics()
        if any(
            getattr(data, k, None) is not None
            for k in ("config_reloads", "open_connections", "last_reload")
        ) or getattr(data, "entrypoints", None):
            return {"result": "read"}
        result = "no_samples"
    except Exception as exc:
        typ = type(exc).__name__
        result = {
            "TraefikConnectionError": "connection",
            "TraefikNotFoundError": "not_found",
            "TimeoutError": "timeout",
            "TraefikAuthenticationError": "denied",
        }.get(typ, "client")
    return {"result": result}


async def run_check(hass, domain):
    if domain not in ("beszel", "traefik"):
        return {"result": "unsupported"}
    loaded = [
        e
        for e in hass.config_entries.async_entries(domain)
        if e.state.value == "loaded" and not e.disabled_by and e.source != "ignore"
    ]
    if len(loaded) != 1:
        return {"result": "entry"}
    entry = loaded[0]
    previous = hass.data.setdefault(BUSY, {})
    if time.monotonic() < previous.get(domain, 0):
        return {"result": "busy"}
    previous[domain] = float("inf")
    try:
        if domain == "traefik":
            return await _probe_proxy(hass, entry)
        hub = getattr(entry, "runtime_data", None)
        if not callable(getattr(hub, "async_request_refresh", None)):
            return {"result": "unsupported"}
        await hub.async_request_refresh()
        return {"result": "refreshed", **_hub_info(entry)}
    except TimeoutError:
        return {"result": "timeout"}
    except Exception:
        return {"result": "failed"}
    finally:
        previous[domain] = time.monotonic() + 10
