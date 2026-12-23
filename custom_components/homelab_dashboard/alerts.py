"""Local, admin-configured Homelab alerts. All delivery goes through HA."""

import asyncio
import logging
import math
import re
import time
from datetime import timedelta

from homeassistant.components import websocket_api
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

KEY = "homelab_dashboard.alerts"
_LOG = logging.getLogger(__name__)
# label, integration, sensor keys, limit, maximum limit, duration or distinct tests
RULES = {
    "service": ("Service down", "uptime_kuma", ("status",), 0, 0, 2),
    "host": ("Server offline", "beszel", ("status",), 0, 0, 2),
    "container": ("Unhealthy container", "beszel", ("container_health",), 0, 0, 5),
    "cpu": ("High CPU", "beszel", ("cpu_usage",), 90, 100, 10),
    "ram": ("High memory use", "beszel", ("memory_usage",), 90, 100, 10),
    "disk": ("Disk nearly full", "beszel", ("disk_usage",), 85, 100, 0),
    "smart": (
        "Drive failure",
        "scrutiny",
        ("overall_device_status", "smart_test_result"),
        0,
        0,
        0,
    ),
    "cert": ("Certificate expiry", "traefik", ("certificate_expiry",), 14, 365, 0),
    "speed": ("Slow download", "speedtest_tracker", ("download",), 500, 100000, 3),
    "proxy": ("Configuration error", "traefik", ("configuration_problem",), 0, 0, 0),
}
MATCH = {(spec[1], k): r for r, spec in RULES.items() for k in spec[2]}
BAD = {
    "down",
    "failed",
    "failure",
    "unhealthy",
    "error",
    "on",
    "failed_smart",
    "failed_scrutiny",
}
GOOD = {"up", "healthy", "passed", "ok", "off", "success"}
RATES = {
    "mbps": 1,
    "mbit/s": 1,
    "mb/s": 1,
    "gbps": 1000,
    "gbit/s": 1000,
    "kbit/s": 0.001,
    "kbps": 0.001,
    "bps": 0.000001,
    "bit/s": 0.000001,
}


def defaults():
    return {
        "enabled": False,
        "target": "",
        "recover": True,
        "rules": {
            r: {"on": True, "limit": s[3], "delay": s[5]} for r, s in RULES.items()
        },
    }


def destinations(hass):
    return sorted(
        name
        for name in hass.services.async_services_for_domain("notify")
        if re.fullmatch(r"mobile_app_[a-z0-9_]+", name)
    )


def validate(payload, targets):
    config = defaults()
    for k in ("enabled", "recover"):
        if type(payload.get(k)) is not bool:
            raise ValueError("Invalid switch")
        config[k] = payload[k]
    target = payload.get("target")
    if target not in targets and (target != "" or config["enabled"]):
        raise ValueError("Select an available phone")
    config["target"] = target
    if not isinstance(payload.get("rules"), dict):
        raise TypeError("Missing rules")
    for r, values in config["rules"].items():
        v = payload["rules"].get(r)
        if not isinstance(v, dict) or type(v.get("on")) is not bool:
            raise ValueError("Missing switch")
        values["on"] = v["on"]
        for k, low, high in (
            ("limit", int(bool(RULES[r][4])), RULES[r][4]),
            ("delay", 1 if r == "speed" else 0, 20 if r == "speed" else 1440),
        ):
            n = v.get(k)
            if type(n) is not int or not low <= n <= high:
                raise ValueError(f"Check {RULES[r][0]} settings")
            values[k] = n
    return config


def reading(rule, state, limit, now):
    if state is None or state.attributes.get("restored"):
        return None
    value = state.state.lower().strip()
    if value in ("unknown", "unavailable", "", "none"):
        return None
    unit = state.attributes.get("unit_of_measurement", "")
    if rule == "cert":
        stamp = dt_util.parse_datetime(value)
        if not stamp or not stamp.tzinfo:
            return None
        days = (stamp.timestamp() - now) / 86400
        return days <= limit, (
            "Expired" if days <= 0 else f"{math.ceil(days)} days left"
        )
    if rule in ("speed", "cpu", "ram", "disk"):
        n = float(value)
        if not math.isfinite(n) or n < 0:
            return None
        if rule == "speed":
            if unit in ("MB/s", "GB/s", "MBps", "KB/s"):
                n *= {"MB/s": 8, "GB/s": 8000, "MBps": 8, "KB/s": 0.008}[unit]
            else:
                n *= RATES[unit.lower()]
            return n < limit, f"{n:g} Mbps"
        if unit != "%":
            return None
        return n >= limit, f"{n:g}%"
    value = re.sub(r"[^a-z0-9]+", "_", value).strip("_")
    if value in BAD | GOOD:
        return value in BAD, value.replace("_", " ")
    return None


class Alerts:
    def __init__(self, hass, source):
        self.hass = hass
        self.source = source
        self.store = Store(hass, 1, KEY)
        self.lock = asyncio.Lock()
        self.config = defaults()
        self.sent = {}
        self.pending = {}
        self.tests = {}
        self.history = []
        self.mute = 0
        self.next_send = self.next_test = 0
        self.error = ""
        self.active = []
        self.counts = {}
        self.revision = 0
        self.closed = False

    def data(self):
        return {
            "config": self.config,
            "sent": self.sent,
            "tests": self.tests,
            "mute": self.mute,
            "history": self.history,
            "revision": self.revision,
        }

    async def start(self):
        saved = await self.store.async_load()
        if saved:
            for k in self.data():
                if k in saved:
                    setattr(self, k, saved[k])
        self.cancel = async_track_time_interval(
            self.hass, self.tick, timedelta(seconds=15)
        )

    async def stop(self):
        self.closed = True
        self.cancel()
        async with self.lock:
            await self.store.async_save(self.data())

    def view(self):
        return {
            "config": self.config,
            "targets": destinations(self.hass),
            "mute": self.mute,
            "history": self.history,
            "error": self.error,
            "active": self.active,
            "counts": self.counts,
            "revision": self.revision,
            "labels": {k: v[0] for k, v in RULES.items()},
        }

    async def push(self, target, title, message):
        if target not in destinations(self.hass):
            raise ValueError("Phone unavailable")
        async with asyncio.timeout(20):
            await self.hass.services.async_call(
                "notify",
                target,
                {
                    "title": title,
                    "message": message,
                    "data": {"url": "/homelab-overview", "group": "homelab_dashboard"},
                },
                blocking=True,
            )

    def scan(self, now):
        sources = self.source(self.hass, {})["sources"]
        counts = {r: 0 for r in RULES}
        values = {}
        fresh = False
        markers = {}
        for e in sources["speedtest_tracker"]["entities"]:
            if e["loaded"] and e["key"] in ("last_test_time", "status"):
                st = self.hass.states.get(e["id"])
                if st and not st.attributes.get("restored"):
                    markers[e["entry"], e["key"]] = st.state.lower()
        for domain, src in sources.items():
            for row in src["entities"]:
                rule = MATCH.get((domain, row["key"]))
                if not rule or not row["loaded"]:
                    continue
                c = self.config["rules"][rule]
                try:
                    res = reading(
                        rule, self.hass.states.get(row["id"]), c["limit"], now
                    )
                    if res is None:
                        continue
                    bad, detail = res
                    ident = (
                        rule + "|" + (row["device"] if rule == "smart" else row["id"])
                    )
                    name = row["name"] or row["id"].split(".", 1)[-1].replace("_", " ")
                    if row["parent"] and rule == "container":
                        name = row["parent"] + " / " + name
                    if rule == "speed":
                        entry = row["entry"]
                        stamp = dt_util.parse_datetime(
                            markers.get((entry, "last_test_time"), "")
                        )
                        status = markers.get((entry, "status"))
                        if (
                            not stamp
                            or not stamp.tzinfo
                            or status
                            and status
                            not in ("completed", "success", "finished", "passed")
                        ):
                            continue
                        marker = stamp.timestamp()
                        last, streak = self.tests.get(ident, [-1, 0])
                        if marker < last:
                            continue
                        if marker > last and c["on"] and self.config["enabled"]:
                            streak = streak + 1 if bad else 0
                            self.tests[ident] = [marker, streak]
                            fresh = True
                        bad = streak > 0
                        detail += f" · {streak}/{c['delay']} slow tests"
                    if ident in values and values[ident][0]:
                        continue
                    values[ident] = (bad, rule, name[:80], detail)
                except (KeyError, AttributeError, ValueError, OverflowError, TypeError):
                    continue
        current = []
        changes = []
        for key, (bad, rule, name, detail) in values.items():
            counts[rule] += 1
            c = self.config["rules"][rule]
            if not self.config["enabled"] or not c["on"]:
                continue
            if bad:
                start = self.pending.setdefault(key, now)
                ready = (
                    self.tests[key][1] >= c["delay"]
                    if rule == "speed"
                    else now - start >= c["delay"] * 60
                )
                phase = "Sent" if key in self.sent else "Ready" if ready else "Pending"
                current.append(
                    {"rule": rule, "name": name, "detail": detail, "phase": phase}
                )
                if ready and key not in self.sent:
                    changes.append((key, True, rule, name, detail))
            else:
                self.pending.pop(key, None)
                if key in self.sent:
                    if self.config["recover"] and now >= self.mute:
                        changes.append((key, False, rule, name, detail))
                    else:
                        self.sent.pop(key)
                        fresh = True
        for key in list(self.pending):
            if key not in values:
                del self.pending[key]
        self.counts, self.active = counts, current
        return changes, fresh

    async def tick(self, _=None):
        if self.closed or self.lock.locked() or not self.config["enabled"]:
            return
        async with self.lock:
            now = int(time.time())
            changes, dirty = self.scan(now)
            if changes and now >= max(self.next_send, self.mute):
                lines = [
                    ("Alert" if bad else "Resolved")
                    + " · "
                    + RULES[rule][0]
                    + " · "
                    + name
                    + " · "
                    + detail
                    for key, bad, rule, name, detail in changes
                ]
                title = (
                    "Homelab" if len(lines) == 1 else f"Homelab · {len(lines)} updates"
                )
                msg = "\n".join(lines[:4])
                if len(lines) > 4:
                    msg += f"\n+ {len(lines) - 4} more. Open Alerts."
                try:
                    await self.push(self.config["target"], title, msg)
                except Exception:  # noqa: BLE001 - isolate errors from third-party notify actions.
                    self.error = "Push failed. Check the selected phone. Active alerts retry in five minutes."
                    self.next_send = now + 300
                    _LOG.warning(
                        "Homelab push failed. Check the mobile app notification action."
                    )
                else:
                    for key, bad, *rest in changes:
                        if bad:
                            self.sent[key] = now
                        else:
                            self.sent.pop(key, None)
                    for record in self.active:
                        if record["phase"] == "Ready":
                            record["phase"] = "Sent"
                    self.history = (
                        [{"at": now, "line": s} for s in lines] + self.history
                    )[:40]
                    self.error = ""
                    self.next_send = now + 30
                    dirty = True
            if dirty:
                await self.store.async_save(self.data())

    async def handle(self, action, p):
        async with self.lock:
            if self.closed:
                raise ValueError("Reload the panel")
            now = int(time.time())
            if action == "test":
                if now < self.next_test:
                    raise ValueError("Wait 15 seconds before testing again")
                self.next_test = now + 15
                await self.push(
                    p.get("target"),
                    "Homelab test",
                    "Home Assistant can reach this phone. Open Homelab → Alerts to finish setup.",
                )
            elif action in ("save", "pause"):
                if p.get("revision") != self.revision:
                    raise ValueError(
                        "Settings changed elsewhere. Reload before saving."
                    )
                if action == "pause":
                    if p.get("hours") not in (0, 1, 4, 12, 24):
                        raise ValueError("Choose a maintenance duration")
                    self.mute = now + p["hours"] * 3600 if p["hours"] else 0
                else:
                    new = validate(p, destinations(self.hass))
                    reset = (
                        new["target"] != self.config["target"]
                        or new["enabled"] != self.config["enabled"]
                    )
                    for r, c in new["rules"].items():
                        if reset or c != self.config["rules"][r]:
                            for items in (self.pending, self.sent, self.tests):
                                for key in list(items):
                                    if key.startswith(r + "|"):
                                        del items[key]
                    self.config = new
                    self.active = []
                    if not new["enabled"]:
                        self.counts = {}
                        self.mute = 0
                    self.error = ""
                    self.next_send = 0
                self.revision += 1
                await self.store.async_save(self.data())
            else:
                raise ValueError("Unknown action")
            return self.view()


@websocket_api.websocket_command(
    {"type": "homelab_dashboard/alerts", "action": str, "payload": dict}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_alerts(hass, connection, msg):
    engine = hass.data.get(KEY)
    if not engine:
        connection.send_error(msg["id"], "not_ready", "Reload the dashboard.")
        return
    try:
        result = await engine.handle(msg["action"], msg["payload"])
    except (ValueError, TypeError) as exc:
        connection.send_error(msg["id"], "invalid", str(exc))
    except Exception:  # noqa: BLE001 - isolate errors from third-party notify actions.
        connection.send_error(
            msg["id"],
            "failed",
            "Request failed. Check the phone and Home Assistant logs.",
        )
    else:
        connection.send_result(msg["id"], result)
