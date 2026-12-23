"""Admin-only dashboard built on Home Assistant's existing entity and device registries."""

from pathlib import Path

from homeassistant import loader
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import __version__ as CORE_VERSION
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .alerts import Alerts, KEY, ws_alerts
from .checks import describe_checks, run_check

DOMAIN = "homelab_dashboard"
PANEL = "homelab-overview"
ASSET = "/homelab_dashboard_assets/panel.js"
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

# Use registry translation keys first. Older entities sometimes have only an ID suffix.
# Do not send credentials, raw unique IDs, device identifiers or configuration URLs.
METRICS = {
    "uptime_kuma": "cert_days_remaining response_time status uptime_1d uptime_30d uptime_365d avg_response_time_1d avg_response_time_30d avg_response_time_365d type",
    "beszel": "container_cpu_usage container_health container_memory_used container_last_report container_network_speed cpu_usage memory_usage disk_usage dashboard_temperature uptime status failed_services security_updates package_updates network_sent_speed network_received_speed smart_problem",
    "scrutiny": "overall_device_status smart_test_result last_smart_update power_on_hours power_cycle_count temperature capacity",
    "speedtest_tracker": "download_avg download_min download_max download upload_avg upload_min upload_max upload ping_min ping_max ping_avg ping_jitter ping packet_loss last_test_time status healthy scheduled total_results",
    "traefik": "http_router_errors http_routers http_services http_service_errors http_middlewares tcp_routers udp_routers configuration_problem backend_unhealthy certificate_expiry certificates open_connections config_reloads requests request_errors error_rate average_response_time router_problem router_status entrypoints version started last_reload",
}
SUFFIXES = {k: sorted(v.split(), key=len, reverse=True) for k, v in METRICS.items()}
ALIASES = {
    "scrutiny": {
        "device_status": "overall_device_status",
        "overall_status": "overall_device_status",
    },
    "beszel": {
        "cpu_percent": "cpu_usage",
        "ram_usage": "memory_usage",
        "memory_percent": "memory_usage",
        "disk_percent": "disk_usage",
    },
    "speedtest_tracker": {
        "download_speed": "download",
        "upload_speed": "upload",
        "last_test": "last_test_time",
    },
}
HIDE = {
    "url",
    "hostname",
    "result_url",
    "hostnames",
    "server",
    "ip_address",
    "port",
    "tags",
}


def metric(item):
    domain = item.platform
    raw = item.translation_key
    aliases = ALIASES.get(domain, {})
    if raw:
        return aliases.get(raw, raw)
    for src in (item.entity_id.split(".", 1)[-1], str(item.unique_id).lower()):
        for name in [*SUFFIXES[domain], *aliases]:
            if src == name or src.endswith("_" + name):
                return aliases.get(name, name)
    return ""


def describe_sources(hass, components):
    devices = dr.async_get(hass)
    registry = er.async_get(hass)
    sources = {}
    by_entry = {}
    for domain in METRICS:
        entries = [
            e
            for e in hass.config_entries.async_entries(domain)
            if e.source != "ignore" and e.disabled_by is None
        ]
        for entry in entries:
            by_entry[entry.entry_id] = entry
        sources[domain] = {
            "installed": domain == "uptime_kuma"
            or domain in components
            or bool(entries),
            "entries": [e.state.value for e in entries],
            "disabled": 0,
            "entities": [],
        }
    for item in registry.entities.values():
        d = item.platform
        entry = by_entry.get(item.config_entry_id)
        if entry is None or entry.domain != d:
            continue
        if not item.entity_id.startswith(("sensor.", "binary_sensor.")):
            continue
        if item.disabled_by:
            sources[d]["disabled"] += 1
            continue
        dev = devices.async_get(item.device_id) if item.device_id else None
        if dev and dev.disabled_by:
            continue
        key = metric(item)
        if key in HIDE:
            continue
        via = (
            devices.async_get(dev.via_device_id) if dev and dev.via_device_id else None
        )
        sources[d]["entities"].append(
            {
                "id": item.entity_id,
                "key": key,
                "device": item.device_id or item.config_entry_id,
                "name": (dev.name_by_user or dev.name or "") if dev else "",
                "parent": (via.name_by_user or via.name or "") if via else "",
                "entry": item.config_entry_id,
                "loaded": entry.state.value == "loaded",
            }
        )
    describe_checks(hass, sources, by_entry)
    return {
        "version": CORE_VERSION,
        "sources": sources,
        "hacs": any(
            e.state.value == "loaded" for e in hass.config_entries.async_entries("hacs")
        ),
    }


@websocket_api.websocket_command({"type": "homelab_dashboard/sources"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_sources(hass, connection, msg):
    if not hass.data.get(DOMAIN):
        connection.send_error(
            msg["id"], "not_ready", "Homelab Dashboard is not loaded."
        )
        return
    components = await loader.async_get_custom_components(hass)
    result = describe_sources(hass, components)
    if engine := hass.data.get(KEY):
        result["alerts"] = engine.view()
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command({"type": "homelab_dashboard/check", "domain": str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_check(hass, connection, msg):
    if not hass.data.get(DOMAIN):
        connection.send_error(
            msg["id"], "not_ready", "Homelab Dashboard is not loaded."
        )
        return
    connection.send_result(msg["id"], await run_check(hass, msg["domain"]))


async def async_setup(hass, config):
    await hass.http.async_register_static_paths(
        [StaticPathConfig(ASSET, str(Path(__file__).with_name("panel.js")), False)]
    )
    websocket_api.async_register_command(hass, ws_alerts)
    websocket_api.async_register_command(hass, ws_sources)
    websocket_api.async_register_command(hass, ws_check)
    return True


async def async_setup_entry(hass, entry):
    engine = Alerts(hass, describe_sources)
    await engine.start()
    try:
        await panel_custom.async_register_panel(
            hass,
            frontend_url_path=PANEL,
            webcomponent_name="homelab-overview-panel",
            sidebar_title="Homelab",
            sidebar_icon="mdi:server-network",
            module_url=ASSET + "?v=1.3.0",
            require_admin=True,
        )
    except Exception:
        await engine.stop()
        raise
    hass.data[KEY] = engine
    hass.data[DOMAIN] = True
    return True


async def async_unload_entry(hass, entry):
    hass.data.pop(DOMAIN, None)
    if engine := hass.data.pop(KEY, None):
        await engine.stop()
    frontend.async_remove_panel(hass, PANEL)
    return True


async def async_remove_entry(hass, entry):
    """Forget the target and history when this dashboard is removed."""
    from homeassistant.helpers.storage import Store

    await Store(hass, 1, KEY).async_remove()
